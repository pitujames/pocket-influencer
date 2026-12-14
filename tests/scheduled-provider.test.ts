import { beforeEach, afterEach, it, expect, vi } from "vitest";
const state = vi.hoisted(() => ({ fetch: vi.fn(), google: vi.fn(), media: vi.fn(), connection: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/integrations/google", () => ({ googleConnection: state.google }));
vi.mock("@/integrations/publish-context", () => ({ connectedPlatformToken: state.connection, privateMedia: state.media, temporaryMediaUrl: async () => "https://media.example.test/private-signed", providerJson: async (r: Response) => { const data = await r.json(); if (!r.ok) throw new Error("Synthetic provider denial"); return data; } }));
import { prepareScheduledProvider, observeScheduledProvider, publishPreparedContainer } from "@/integrations/scheduled-provider";
import { publishingBundle } from "@/domain/publishing-source";
const content = publishingBundle([{ id: "source", kind: "direct_upload_brief", approved: true, revision: 1, payload: { title: "Factual synthetic test", description: "A synthetic test release never sent to any live platform", language: "Hinglish" } }])!.plan.packages.find(p => p.platform === "youtube")!;
const context = (platform: "youtube" | "facebook" | "instagram" | "threads" = "youtube") => ({ userId: "owner", channelId: "channel", platform, pathname: "final/project/synthetic.mp4", content: { ...content, platform }, publishAt: "2030-01-01T11:30:00.000Z" });
beforeEach(() => {
  state.fetch.mockReset(); state.google.mockReset().mockResolvedValue({ accessToken: "synthetic-google", scope: "youtube.upload youtube.readonly" });
  state.connection.mockReset().mockResolvedValue({ accessToken: "synthetic-meta", externalAccountId: "synthetic-account" });
  state.media.mockReset().mockResolvedValue({ statusCode: 200, blob: { size: 4, contentType: "video/mp4" }, stream: new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1, 2, 3, 4])); c.close(); } }) });
  vi.stubGlobal("fetch", state.fetch);
});
afterEach(() => vi.unstubAllGlobals());
const json = (data: unknown) => new Response(JSON.stringify(data));
it("sends YouTube private publishAt metadata early, uploading once behind the durable checkpoint", async () => {
  const order: string[] = []; state.fetch.mockImplementation(async (url, init) => {
    if (String(url).includes("/channels?")) return json({ items: [{ id: "synthetic-yt" }] });
    order.push(init.method);
    if (init.method === "POST") { const body = JSON.parse(init.body); expect(body.status).toEqual({ privacyStatus: "private", publishAt: context().publishAt, selfDeclaredMadeForKids: false }); return new Response("{}", { headers: { location: "https://www.googleapis.com/upload/session/synthetic" } }); }
    return json({ id: "synthetic-video" });
  });
  const result = await prepareScheduledProvider(context(), async () => { order.push("durable-checkpoint"); });
  expect(order).toEqual(["durable-checkpoint", "POST", "PUT"]); expect(result).toMatchObject({ id: "synthetic-video", kind: "native" });
});
it("fails before any upload when YouTube scope or cloud source is missing", async () => {
  state.google.mockResolvedValue({ accessToken: "synthetic", scope: "openid email" }); const before = vi.fn(); await expect(prepareScheduledProvider(context(), before)).rejects.toThrow("permission"); expect(before).not.toHaveBeenCalled(); expect(state.fetch).not.toHaveBeenCalled();
});
it("does not accept an arbitrary upload-host redirect", async () => {
  state.fetch.mockResolvedValueOnce(json({ items: [{ id: "synthetic-yt" }] })).mockResolvedValueOnce(new Response("{}", { headers: { location: "https://attacker.invalid/upload" } }));
  await expect(prepareScheduledProvider(context(), vi.fn())).rejects.toThrow("verified"); expect(state.fetch).toHaveBeenCalledTimes(2);
});
it("requires YouTube's exact private schedule and processed readiness independently", async () => {
  state.fetch.mockResolvedValueOnce(json({ items: [{ id: "synthetic-yt" }] })).mockResolvedValueOnce(json({ items: [{ status: { privacyStatus: "private", uploadStatus: "uploaded", publishAt: context().publishAt } }] }));
  expect(await observeScheduledProvider(context(), { id: "synthetic", kind: "native" })).toMatchObject({ scheduled: true, ready: false, published: false });
});
it("never turns a wrong YouTube release time into a verified schedule", async () => {
  state.fetch.mockResolvedValueOnce(json({ items: [{ id: "synthetic-yt" }] })).mockResolvedValueOnce(json({ items: [{ status: { privacyStatus: "private", uploadStatus: "processed", publishAt: "2030-01-01T12:30:00Z" } }] }));
  expect(await observeScheduledProvider(context(), { id: "synthetic", kind: "native" })).toMatchObject({ scheduled: false, ready: true, published: false });
});
it("sends Facebook published=false and the Unix release instant rather than publishing now", async () => {
  state.fetch.mockResolvedValue(json({ id: "synthetic-fb" })); await prepareScheduledProvider(context("facebook"), vi.fn()); const body = state.fetch.mock.calls[0][1].body as URLSearchParams;
  expect(body.get("published")).toBe("false"); expect(body.get("scheduled_publish_time")).toBe(String(Date.parse(context().publishAt) / 1000));
});
it("does not accept a Facebook ID alone as readiness or schedule confirmation", async () => {
  state.fetch.mockResolvedValue(json({ id: "synthetic-fb" })); expect(await observeScheduledProvider(context("facebook"), { id: "synthetic-fb", kind: "native" })).toMatchObject({ scheduled: false, ready: false, published: false });
});
it.each(["threads", "instagram"] as const)("creates a %s container without calling public publish", async platform => {
  state.fetch.mockResolvedValue(json({ id: "synthetic-container" })); const before = vi.fn(); expect(await prepareScheduledProvider(context(platform), before)).toEqual({ id: "synthetic-container", kind: "container" }); expect(before).toHaveBeenCalledOnce(); expect(String(state.fetch.mock.calls[0][0])).not.toContain("publish"); expect(state.fetch).toHaveBeenCalledOnce();
});
it("uses Threads status, not Instagram status_code, and publishes only its confirmed container ID", async () => {
  state.fetch.mockResolvedValueOnce(json({ status: "FINISHED" })).mockResolvedValueOnce(json({ id: "synthetic-public" })).mockResolvedValueOnce(json({ permalink: "https://www.threads.com/@synthetic/post/test" }));
  expect(await observeScheduledProvider(context("threads"), { id: "synthetic-container", kind: "container" })).toMatchObject({ ready: true, published: false });
  expect(new URL(state.fetch.mock.calls[0][0]).searchParams.get("fields")).toBe("status");
  const before = vi.fn(); expect(await publishPreparedContainer(context("threads"), { id: "synthetic-container", kind: "container" }, before)).toMatchObject({ id: "synthetic-public" }); expect(before).toHaveBeenCalledOnce(); expect(state.fetch.mock.calls[1][1].body.get("creation_id")).toBe("synthetic-container");
});
