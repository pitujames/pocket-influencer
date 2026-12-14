import "server-only";
import type { PlatformPackage } from "@/domain/contracts";
import type { SchedulePlatform } from "@/domain/scheduled-release";
import { connectedPlatformToken, privateMedia, temporaryMediaUrl, providerJson } from "./publish-context";
import { googleConnection } from "./google";
import { publishCaption, publishDescription } from "./publish-caption";

type Context = { userId: string; channelId: string; platform: SchedulePlatform; pathname: string; content: PlatformPackage; publishAt: string; accountId?: string };
export type ScheduleReceipt = { id: string; kind: "native" | "container"; url?: string };
export type ProviderObservation = { ready: boolean; published: boolean; scheduled: boolean; failed: boolean; url?: string };
type BeforeWrite = () => Promise<void>;
const fbBase = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION ?? "v24.0"}`;
const metaBase = (platform: SchedulePlatform) => platform === "instagram" ? "https://graph.instagram.com" : platform === "threads" ? "https://graph.threads.net/v1.0" : fbBase();
const form = (values: Record<string, string>) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(values), cache: "no-store" as const, signal: AbortSignal.timeout(25_000) });

export async function scheduleConnection(context: Pick<Context, "platform" | "userId" | "channelId">) {
  if (context.platform === "youtube") {
    const google = await googleConnection(context.userId);
    if (!google?.accessToken || !google.scope.includes("youtube.upload")) throw new Error("Reconnect YouTube with upload permission before scheduling.");
    const identity = await providerJson(await fetch("https://www.googleapis.com/youtube/v3/channels?part=id&mine=true", { headers: { Authorization: `Bearer ${google.accessToken}` }, cache: "no-store", signal: AbortSignal.timeout(12_000) }));
    const channels = identity.items as Array<{ id?: string }> | undefined;
    if (channels?.length !== 1 || !channels[0].id) throw new Error("The connected YouTube channel could not be confirmed.");
    return { token: google.accessToken, accountId: channels[0].id };
  }
  const connection = await connectedPlatformToken(context.channelId, context.platform);
  if (!connection) throw new Error(`Reconnect ${context.platform} before scheduling.`);
  return { token: connection.accessToken, accountId: connection.externalAccountId };
}

/** Never calls a model. Every remote write is preceded by a durable uncertainty marker. */
export async function prepareScheduledProvider(context: Context, beforeWrite: BeforeWrite): Promise<ScheduleReceipt> {
  const connection = await scheduleConnection(context);
  if (context.accountId && context.accountId !== connection.accountId) throw new Error("Destination account changed before preparation.");
  if (context.platform === "youtube") {
    const media = await privateMedia(context.pathname);
    if (!media || media.statusCode !== 200) throw new Error("The approved cloud video is unavailable. Upload it before scheduling.");
    await beforeWrite();
    const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST", headers: { Authorization: `Bearer ${connection.token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(media.blob.size), "X-Upload-Content-Type": media.blob.contentType || "video/mp4" },
      body: JSON.stringify({ snippet: { title: context.content.title.slice(0, 100), description: publishDescription(context.content), tags: context.content.keywords.slice(0, 25), categoryId: "22" }, status: { privacyStatus: "private", publishAt: context.publishAt, selfDeclaredMadeForKids: false } }),
      cache: "no-store", signal: AbortSignal.timeout(20_000),
    });
    await providerJson(init.clone());
    const uploadUrl = init.headers.get("location");
    if (!uploadUrl || new URL(uploadUrl).protocol !== "https:" || !["www.googleapis.com", "upload.youtube.com"].includes(new URL(uploadUrl).hostname)) throw new Error("YouTube upload session could not be verified.");
    const result = await providerJson(await fetch(uploadUrl, { method: "PUT", headers: { "Content-Length": String(media.blob.size), "Content-Type": media.blob.contentType || "video/mp4" }, body: media.stream, duplex: "half", cache: "no-store", signal: AbortSignal.timeout(190_000) } as RequestInit & { duplex: "half" }));
    if (typeof result.id !== "string") throw new Error("YouTube upload needs review before another attempt.");
    return { id: result.id, kind: "native", url: `https://www.youtube.com/watch?v=${result.id}` };
  }
  const mediaUrl = await temporaryMediaUrl(context.pathname), base = metaBase(context.platform);
  await beforeWrite();
  if (context.platform === "facebook") {
    const data = await providerJson(await fetch(`${base}/${encodeURIComponent(connection.accountId)}/videos`, { ...form({ file_url: mediaUrl, title: context.content.title, description: publishCaption(context.content), published: "false", scheduled_publish_time: String(Math.floor(Date.parse(context.publishAt) / 1000)), access_token: connection.token }), signal: AbortSignal.timeout(65_000) }));
    if (typeof data.id !== "string") throw new Error("Facebook did not return a schedule receipt.");
    return { id: data.id, kind: "native", url: `https://www.facebook.com/${data.id}` };
  }
  const path = context.platform === "instagram" ? "media" : "threads";
  const fields = context.platform === "instagram" ? { media_type: "REELS", caption: publishCaption(context.content), share_to_feed: "true", ...(context.content.people?.confirmed && context.content.people.tags.length ? { user_tags: JSON.stringify(context.content.people.tags.map(username => ({ username }))) } : {}) } : { media_type: "VIDEO", text: publishCaption(context.content) };
  const created = await providerJson(await fetch(`${base}/${encodeURIComponent(connection.accountId)}/${path}`, form({ ...fields, video_url: mediaUrl, access_token: connection.token } as Record<string, string>)));
  if (typeof created.id !== "string") throw new Error("The platform did not return a prepared-media receipt.");
  return { id: created.id, kind: "container" };
}

export async function observeScheduledProvider(context: Context, receipt: ScheduleReceipt): Promise<ProviderObservation> {
  const { token } = await scheduleConnection(context);
  if (context.platform === "youtube") {
    const url = new URL("https://www.googleapis.com/youtube/v3/videos"); url.search = new URLSearchParams({ part: "status,processingDetails", id: receipt.id }).toString();
    const data = await providerJson(await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(15_000) }));
    const item = (data.items as Array<{ status?: { privacyStatus?: string; uploadStatus?: string; publishAt?: string }; processingDetails?: { processingStatus?: string } }> | undefined)?.[0];
    const status = item?.status, ready = status?.uploadStatus === "processed" || item?.processingDetails?.processingStatus === "succeeded";
    return { ready, published: status?.privacyStatus === "public" && ready, scheduled: status?.privacyStatus === "private" && Date.parse(status.publishAt ?? "") === Date.parse(context.publishAt), failed: !status || ["failed", "rejected", "deleted"].includes(status.uploadStatus ?? ""), url: receipt.url };
  }
  const url = new URL(`${metaBase(context.platform)}/${encodeURIComponent(receipt.id)}`);
  const fields = context.platform === "facebook" ? "status,published,scheduled_publish_time,permalink_url" : context.platform === "instagram" ? "status_code" : "status";
  url.search = new URLSearchParams({ fields, access_token: token }).toString();
  const data = await providerJson(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) }));
  if (context.platform === "facebook") {
    const status = data.status as { video_status?: string } | undefined;
    const ready = status?.video_status === "ready";
    const at = typeof data.scheduled_publish_time === "number" || typeof data.scheduled_publish_time === "string" ? Number(data.scheduled_publish_time) * 1000 : NaN;
    return { ready, published: data.published === true && ready, scheduled: data.published === false && at === Math.floor(Date.parse(context.publishAt) / 1000) * 1000, failed: status?.video_status === "error", url: typeof data.permalink_url === "string" ? data.permalink_url : receipt.url };
  }
  const state = String(context.platform === "instagram" ? data.status_code : data.status).toUpperCase();
  return { ready: state === "FINISHED", published: false, scheduled: false, failed: ["ERROR", "EXPIRED", "PUBLISHED"].includes(state) };
}

export async function publishPreparedContainer(context: Context, receipt: ScheduleReceipt, beforeWrite: BeforeWrite) {
  if (receipt.kind !== "container" || !["threads", "instagram"].includes(context.platform)) throw new Error("Unsupported prepared destination.");
  const { token, accountId } = await scheduleConnection(context), base = metaBase(context.platform);
  if (context.accountId && context.accountId !== accountId) throw new Error("Destination account changed before publication.");
  await beforeWrite();
  const data = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/${context.platform === "instagram" ? "media_publish" : "threads_publish"}`, form({ creation_id: receipt.id, access_token: token })));
  if (typeof data.id !== "string") throw new Error("Publication receipt is unavailable. Check the destination before another attempt.");
  const detailsUrl = new URL(`${base}/${encodeURIComponent(data.id)}`); detailsUrl.search = new URLSearchParams({ fields: "permalink", access_token: token }).toString();
  const details = await providerJson(await fetch(detailsUrl, { cache: "no-store", signal: AbortSignal.timeout(12_000) })).catch(() => ({} as Record<string, unknown>));
  return { id: data.id, url: typeof details.permalink === "string" ? details.permalink : undefined };
}
