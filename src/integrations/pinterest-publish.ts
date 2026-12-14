import "server-only";
import type { PlatformPackage } from "@/domain/contracts";
import { privateMedia, providerJson, temporaryMediaUrl } from "./publish-context";

export type PinterestBoard = { id: string; name: string };

export async function listPinterestBoards(accessToken: string): Promise<PinterestBoard[]> {
  const url = new URL("https://api.pinterest.com/v5/boards");
  url.searchParams.set("page_size", "100");
  const data = await providerJson(await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  }));
  if (!Array.isArray(data.items)) return [];
  return data.items.flatMap(item => {
    if (!item || typeof item !== "object") return [];
    const value = item as Record<string, unknown>;
    return typeof value.id === "string" && typeof value.name === "string" ? [{ id: value.id, name: value.name }] : [];
  });
}

function multipartUploadBody(boundary: string, fields: Record<string, unknown>, file: ReadableStream<Uint8Array>, contentType: string) {
  const encoder = new TextEncoder();
  const clean = (value: string) => value.replace(/[\r\n"]/g, "");
  const fieldParts = Object.entries(fields).map(([name, value]) =>
    `--${boundary}\r\nContent-Disposition: form-data; name="${clean(name)}"\r\n\r\n${String(value)}\r\n`,
  ).join("");
  const prefix = encoder.encode(`${fieldParts}--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="creatorcrew-video.mp4"\r\nContent-Type: ${clean(contentType)}\r\n\r\n`);
  const suffix = encoder.encode(`\r\n--${boundary}--\r\n`);
  const reader = file.getReader();
  let phase: "prefix" | "file" | "suffix" = "prefix";
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (phase === "prefix") { controller.enqueue(prefix); phase = "file"; return; }
      if (phase === "file") {
        const next = await reader.read();
        if (!next.done) { controller.enqueue(next.value); return; }
        phase = "suffix";
      }
      controller.enqueue(suffix);
      controller.close();
    },
    cancel() { void reader.cancel(); },
  });
  return { stream, overhead: prefix.byteLength + suffix.byteLength };
}

async function waitForPinterestMedia(accessToken: string, mediaId: string) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const data = await providerJson(await fetch(`https://api.pinterest.com/v5/media/${encodeURIComponent(mediaId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store", signal: AbortSignal.timeout(20_000),
    }));
    const status = typeof data.status === "string" ? data.status.toLowerCase() : "";
    if (status === "succeeded") return;
    if (status === "failed") throw new Error("Pinterest could not process the uploaded video.");
    await new Promise(resolve => setTimeout(resolve, 2_000));
  }
  throw new Error("Pinterest is still processing the video. Retry publishing in a moment.");
}

export async function publishPinterestVideo(args: {
  accessToken: string;
  videoPathname: string;
  coverPathname: string;
  boardId: string;
  item: PlatformPackage;
}) {
  const registered = await providerJson(await fetch("https://api.pinterest.com/v5/media", {
    method: "POST",
    headers: { Authorization: `Bearer ${args.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ media_type: "video" }), cache: "no-store", signal: AbortSignal.timeout(20_000),
  }));
  if (typeof registered.media_id !== "string" || typeof registered.upload_url !== "string" || !registered.upload_parameters || typeof registered.upload_parameters !== "object") {
    throw new Error("Pinterest did not create a video upload session.");
  }

  const video = await privateMedia(args.videoPathname);
  if (!video || video.statusCode !== 200) throw new Error("The final video could not be read from private storage.");
  const boundary = `creatorcrew-${crypto.randomUUID()}`;
  const body = multipartUploadBody(boundary, registered.upload_parameters as Record<string, unknown>, video.stream, video.blob.contentType || "video/mp4");
  const upload = await fetch(registered.upload_url, {
    method: "POST",
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, "Content-Length": String(video.blob.size + body.overhead) },
    body: body.stream, duplex: "half", cache: "no-store", signal: AbortSignal.timeout(240_000),
  } as RequestInit & { duplex: "half" });
  if (!upload.ok) throw new Error(`Pinterest video upload returned ${upload.status}.`);
  await waitForPinterestMedia(args.accessToken, registered.media_id);

  const coverImageUrl = await temporaryMediaUrl(args.coverPathname);
  const description = [args.item.description || args.item.caption, args.item.hashtags.map(tag => `#${tag.replace(/^#/, "")}`).join(" ")].filter(Boolean).join("\n\n").slice(0, 800);
  const pin = await providerJson(await fetch("https://api.pinterest.com/v5/pins", {
    method: "POST",
    headers: { Authorization: `Bearer ${args.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      board_id: args.boardId,
      title: args.item.title.slice(0, 100),
      description,
      media_source: { source_type: "video_id", cover_image_url: coverImageUrl, media_id: registered.media_id },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  }));
  if (typeof pin.id !== "string") throw new Error("Pinterest accepted the request but did not return a Pin ID.");
  return { id: pin.id, url: `https://www.pinterest.com/pin/${pin.id}/` };
}
