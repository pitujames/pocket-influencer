import { beforeAll, beforeEach, afterAll, it, expect, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import { testDNA } from "./fixtures/crew-plan";
const state = vi.hoisted(() => ({ db: null as unknown as PgliteDatabase<typeof schema>, user: { id: "owner" } as { id: string } | null, account: "synthetic-account", prepare: vi.fn(), observe: vi.fn(), publish: vi.fn(), network: vi.fn(), after: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/db/client", () => ({ databaseConfigured: true, get db() { return state.db; } }));
vi.mock("@/lib/current-user", () => ({ currentUser: async () => state.user }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async () => ({ ...await vi.importActual<any>("next/server"), after: state.after }));
vi.mock("@/integrations/scheduled-provider", () => ({ scheduleConnection: async () => ({ token: "synthetic-not-valid", accountId: state.account }), prepareScheduledProvider: state.prepare, observeScheduledProvider: state.observe, publishPreparedContainer: state.publish }));
import { saveCloudScheduleAction, cancelCloudScheduleAction, preparePostingSchedulerAction, disconnectPostingSchedulerAction } from "@/app/actions/cloud-schedule";
import { prepareScheduleAccess, authenticateScheduleAccess, scheduleAccessStatus } from "@/automation/schedule-access";
import { scheduleBeatKey } from "@/domain/schedule-key";
import { commentSchedulerKey } from "@/domain/comment-scheduler";
import { SCHEDULE_JOB } from "@/domain/scheduled-release";
import { publishingBundle } from "@/domain/publishing-source";
import { releaseFingerprint } from "@/integrations/release-context";
import { advanceScheduledRelease, runChannelSchedules } from "@/automation/scheduled-releases";
import { GET } from "@/app/api/automation/schedules/tick/route";
let pg: PGlite, channelId: string, foreign: string, projectId: string, videoId: string;
beforeAll(async () => {
  pg = new PGlite();
  for (const n of ["0000_heavy_swarm.sql", "0001_outgoing_darkstar.sql", "0002_greedy_deathbird.sql"]) await pg.exec(await readFile(new URL(`../drizzle/${n}`, import.meta.url), "utf8"));
  state.db = drizzle(pg, { schema });
}, 30_000);
beforeEach(async () => {
  await pg.exec('TRUNCATE "user" CASCADE'); state.user = { id: "owner" }; state.account = "synthetic-account";
  state.prepare.mockReset().mockImplementation(async (context, before) => { await before(); return { id: "synthetic-upload", kind: ["youtube", "facebook"].includes(context.platform) ? "native" : "container", url: context.platform === "youtube" ? "https://www.youtube.com/watch?v=synthetic" : undefined }; });
  state.observe.mockReset().mockResolvedValue({ ready: true, published: false, scheduled: true, failed: false });
  state.publish.mockReset().mockImplementation(async (_context, _receipt, before) => { await before(); return { id: "synthetic-public-post", url: "https://www.threads.com/@synthetic/post/test" }; });
  state.network.mockReset().mockRejectedValue(new Error("External network is forbidden in this suite")); vi.stubGlobal("fetch", state.network); state.after.mockReset();
  vi.stubEnv("CREATOR_AUTOMATION_SECRET", "synthetic-root-" + "x".repeat(40)); vi.stubEnv("CREATOR_AUTOMATION_PAUSED", "false"); vi.stubEnv("CREATOR_AUTOMATION_MODE", "comments_only"); vi.stubEnv("CREATOR_SCHEDULES_ENABLED", "true");
  await state.db.insert(schema.users).values([{ id: "owner", name: "Owner", email: "owner@example.test" }, { id: "other", name: "Other", email: "other@example.test" }]);
  const rows = await state.db.insert(schema.channels).values([{ userId: "owner", name: "SYNTHETIC", dna: testDNA }, { userId: "other", name: "FOREIGN", dna: testDNA }]).returning(); channelId = rows[0].id; foreign = rows[1].id;
  const [project] = await state.db.insert(schema.projects).values({ channelId, title: "SYNTHETIC SCHEDULE", originalIdea: "No public action", stage: "publish", nextAction: "Review" }).returning(); projectId = project.id;
  const sourceId = randomUUID(); videoId = randomUUID();
  await state.db.insert(schema.artifacts).values([{ id: sourceId, projectId, kind: "direct_upload_brief", revision: 1, approved: true, payload: { title: "SYNTHETIC SCHEDULE", description: "A synthetic finished video fixture, never uploaded to a live platform.", language: "Hinglish" } }, { id: videoId, projectId, kind: "final_video", revision: 1, approved: true, payload: { sourceArtifactId: sourceId, pathname: `final/${projectId}/synthetic.mp4`, contentType: "video/mp4" } }]);
  let found = await artifacts(), bundle = publishingBundle(found)!;
  await state.db.insert(schema.artifacts).values({ projectId, kind: "publish_copy", revision: 1, approved: true, payload: { sourceArtifactId: sourceId, videoArtifactId: videoId, releaseReviewRequired: true, packages: bundle.plan.packages } });
  found = await artifacts(); bundle = publishingBundle(found)!;
  await state.db.insert(schema.artifacts).values({ projectId, kind: "release_approval", revision: 1, approved: true, payload: { fingerprint: releaseFingerprint(bundle), destinations: ["youtube", "facebook", "threads", "instagram"].map(platform => ({ platform })) } });
  await prepareScheduleAccess("owner", channelId);
  await state.db.insert(schema.jobs).values({ type: "schedule_heartbeat", status: "connected", idempotencyKey: scheduleBeatKey(channelId), input: { channelId }, output: { completedAt: new Date().toISOString(), scope: "schedules_v1", channelId } });
});
afterAll(async () => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await pg.close(); });
async function artifacts() { return state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId, projectId)); }
async function latest() { return (await state.db.select().from(schema.jobs).where(eq(schema.jobs.type, SCHEDULE_JOB)))[0]; }
async function post() { return (await state.db.select().from(schema.publications).where(eq(schema.publications.projectId, projectId)))[0]; }
async function save(platform = "threads") { const r = await saveCloudScheduleAction({ projectId, platform, publishAt: new Date(Date.now() + 60 * 60_000).toISOString() }); expect(r).toMatchObject({ ok: true }); return latest(); }
async function move(minutes: number) { const j = await latest(), at = new Date(Date.now() + minutes * 60_000); await state.db.update(schema.jobs).set({ input: { ...j.input, publishAt: at.toISOString(), prepareAt: new Date(at.getTime() - 30 * 60_000).toISOString(), readyBy: new Date(at.getTime() - 15 * 60_000).toISOString() }, output: { ...j.output, nextCheckAt: null } }).where(eq(schema.jobs.id, j.id)); await state.db.update(schema.publications).set({ scheduledFor: at }).where(eq(schema.publications.projectId, projectId)); return latest(); }
async function advance() { return advanceScheduledRelease(await latest(), channelId, "owner"); }

it("saves only an owned, reviewed, sufficiently early release without making an upload", async () => {
  const job = await save(); expect(job.input).toMatchObject({ userId: "owner", channelId, videoId, scope: "schedules_v1", accountId: "synthetic-account" }); expect((await post()).status).toBe("scheduled_pending"); expect(state.prepare).not.toHaveBeenCalled(); expect(state.network).not.toHaveBeenCalled();
});
it("rejects past/too-close times, foreign projects and disconnected workers", async () => {
  const input = { projectId, platform: "youtube", publishAt: new Date(Date.now() + 60 * 60_000).toISOString() };
  expect((await saveCloudScheduleAction({ ...input, publishAt: new Date(Date.now() + 10 * 60_000).toISOString() })).ok).toBe(false);
  state.user = { id: "other" }; expect((await saveCloudScheduleAction(input)).ok).toBe(false); state.user = { id: "owner" };
  await state.db.update(schema.jobs).set({ status: "starting", output: { acceptedAt: new Date().toISOString(), scope: "comments_only" } }).where(eq(schema.jobs.idempotencyKey, scheduleBeatKey(channelId)));
  expect((await saveCloudScheduleAction(input)).ok).toBe(false); expect(await state.db.select().from(schema.publications)).toHaveLength(0);
});
it("does not make a second schedule for the same destination after two concurrent saves", async () => {
  const input = { projectId, platform: "threads", publishAt: new Date(Date.now() + 60 * 60_000).toISOString() };
  const results = await Promise.all([saveCloudScheduleAction(input), saveCloudScheduleAction(input)]); expect(results.filter(r => r.ok)).toHaveLength(1); expect(await state.db.select().from(schema.publications)).toHaveLength(1);
});
it("waits until T-30 to prepare containers, then saves readiness before T-15 without early public delivery", async () => {
  await save(); await advance(); expect(state.prepare).not.toHaveBeenCalled(); await move(25); await advance(); expect((await latest()).status).toBe("processing"); await advance(); expect((await latest()).status).toBe("ready"); expect((await latest()).output?.readyAt).toBeTruthy(); expect(state.publish).not.toHaveBeenCalled();
});
it("delivers only the prepared object at the due time and deduplicates later ticks", async () => {
  await save(); await move(25); await advance(); await advance(); await move(-0.01); await advance(); expect(state.publish).toHaveBeenCalledOnce(); expect((await post()).status).toBe("published"); expect((await post()).externalPostId).toBe("synthetic-public-post"); await advance(); expect(state.publish).toHaveBeenCalledOnce();
});
it.each(["youtube", "facebook"])("hands %s its native schedule early, then confirms public visibility independently", async platform => {
  await save(platform); await advance(); expect(state.prepare).toHaveBeenCalledOnce(); expect((await latest()).status).toBe("native_scheduled"); expect((await post()).status).toBe("scheduled_native_pending"); await advance(); expect((await latest()).output?.readyAt).toBeTruthy(); expect((await post()).status).toBe("scheduled"); expect((await post()).publishedAt).toBeNull();
  await move(-0.01); state.observe.mockResolvedValue({ ready: true, scheduled: false, published: true, failed: false }); await advance(); expect((await post()).status).toBe("published"); expect(state.publish).not.toHaveBeenCalled();
});
it("does not treat uploaded-but-processing as ready at the T-15 check", async () => {
  await save("youtube"); await advance(); await move(14); state.observe.mockResolvedValue({ ready: false, scheduled: true, published: false, failed: false }); await advance(); expect((await latest()).output?.readyAt).toBeUndefined(); expect((await latest()).output?.readyDeadlineMissed).toBe(true);
});
it("preserves a missed readiness deadline even if processing completes later",async()=>{await save("youtube");await advance();await move(14);state.observe.mockResolvedValueOnce({ready:false,scheduled:true,published:false,failed:false});await advance();await move(13);await advance();expect((await latest()).output?.readyAt).toBeTruthy();expect((await latest()).output?.readyDeadlineMissed).toBe(true);});
it("holds an interrupted upload and never retries an uncertain native schedule", async () => {
  await save("youtube"); state.prepare.mockImplementation(async (_context, before) => { await before(); throw new Error("synthetic lost response"); }); await advance(); expect((await latest()).status).toBe("needs_review"); await advance(); expect(state.prepare).toHaveBeenCalledOnce();
});
it("holds a lost public-send result and never republishes the container", async () => {
  await save(); await move(25); await advance(); await advance(); await move(-0.01); state.publish.mockImplementation(async (_context, _receipt, before) => { await before(); throw new Error("synthetic timeout"); }); await advance(); expect((await latest()).status).toBe("needs_review"); await advance(); expect(state.publish).toHaveBeenCalledOnce();
});
it("does not post late after a worker outage", async () => { await save(); await move(25); await advance(); await advance(); await move(-3); await advance(); expect((await latest()).status).toBe("missed"); expect(state.publish).not.toHaveBeenCalled(); });
it("a changed approved video blocks preparation", async () => { await save("youtube"); await state.db.update(schema.artifacts).set({ approved: false }).where(eq(schema.artifacts.id, videoId)); await advance(); expect(state.prepare).not.toHaveBeenCalled(); expect((await latest()).status).toBe("failed"); });
it("rejects an account swap after approval", async () => { await save("youtube"); state.account = "different-account"; await advance(); expect(state.prepare).not.toHaveBeenCalled(); expect((await latest()).status).toBe("failed"); });
it("cancels a pending container schedule without affecting comment policies or native schedules", async () => {
  await save(); expect(await cancelCloudScheduleAction({ projectId, platform: "threads" })).toMatchObject({ ok: true }); expect((await latest()).status).toBe("cancelled"); expect((await post()).status).toBe("draft"); await advance(); expect(state.prepare).not.toHaveBeenCalled();
});
it("does not claim a local cancellation removed an already accepted provider schedule", async () => { await save("youtube"); await advance(); expect((await cancelCloudScheduleAction({ projectId, platform: "youtube" })).ok).toBe(false); expect((await latest()).status).toBe("native_scheduled"); });
it("adopts a concurrent provider visibility confirmation without downgrading or reuploading",async()=>{await save("youtube");await advance();await state.db.update(schema.publications).set({status:"published",publishedAt:new Date()}).where(eq(schema.publications.projectId,projectId));await advance();expect((await latest()).status).toBe("published");expect((await post()).status).toBe("published");expect(state.prepare).toHaveBeenCalledOnce();expect(state.publish).not.toHaveBeenCalled();});
it("scopes the wake-up key by channel and purpose and rejects the comment key", async () => {
  expect((await preparePostingSchedulerAction({ channelId: foreign, approved: true })).ok).toBe(false);
  const key = await prepareScheduleAccess("owner", channelId); expect(await authenticateScheduleAccess(key.header)).toEqual({ channelId, userId: "owner" });
  const commentKey = `Bearer ${commentSchedulerKey(channelId, randomUUID(), process.env.CREATOR_AUTOMATION_SECRET!)}`;
  expect((await GET(new Request(key.url, { headers: { authorization: commentKey } }))).status).toBe(401);
  expect((await GET(new Request(key.url, { headers: { authorization: key.header } }))).status).toBe(202); expect(state.after).toHaveBeenCalledOnce(); expect(JSON.stringify(await state.db.select().from(schema.jobs))).not.toContain(key.header);
  await disconnectPostingSchedulerAction(channelId); expect(await authenticateScheduleAccess(key.header)).toBeNull();
});
it("a tick dispatch is not a completed healthy worker and does not access legacy publish/Story/DM queues", async () => {
  await state.db.delete(schema.jobs).where(eq(schema.jobs.idempotencyKey, scheduleBeatKey(channelId)));
  await state.db.insert(schema.jobs).values(["scheduled_publish", "release_story", "requested_link_dm"].map(type => ({ projectId, type, status: "pending", idempotencyKey: `legacy-${type}`, input: {} })));
  expect((await scheduleAccessStatus(channelId)).ready).toBe(false); await runChannelSchedules(channelId, "owner"); expect((await scheduleAccessStatus(channelId)).ready).toBe(true); expect(state.prepare).not.toHaveBeenCalled(); expect(state.publish).not.toHaveBeenCalled(); expect(state.network).not.toHaveBeenCalled();
});
it("two workers cannot claim and prepare the same release twice", async () => { const job = await save("youtube"); await Promise.all([advanceScheduledRelease(job, channelId, "owner"), advanceScheduledRelease({ ...job }, channelId, "owner")]); expect(state.prepare).toHaveBeenCalledOnce(); });
it("the emergency pause and revoked channel access prevent all new provider writes", async () => { await save("youtube"); vi.stubEnv("CREATOR_AUTOMATION_PAUSED", "true"); expect(await runChannelSchedules(channelId, "owner")).toBe(false); vi.stubEnv("CREATOR_AUTOMATION_PAUSED", "false"); await disconnectPostingSchedulerAction(channelId); expect(await runChannelSchedules(channelId, "owner")).toBe(false); expect(state.prepare).not.toHaveBeenCalled(); });
