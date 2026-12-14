import { beforeAll, beforeEach, afterAll, afterEach, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as schema from "@/db/schema";
import { testDNA, testPlan } from "./fixtures/crew-plan";
const state = vi.hoisted(() => ({ db: null as unknown as PgliteDatabase<typeof schema>, user: { id: "worker-owner" } as { id: string } | null, network: vi.fn(() => { throw new Error("No live network in readiness tests"); }) }));
vi.mock("server-only", () => ({}));
vi.mock("@/db/client", () => ({ databaseConfigured: true, get db() { return state.db; } }));
vi.mock("@/lib/current-user", () => ({ currentUser: async () => state.user }));
import { schedulerAvailable, replySchedulerAvailable } from "@/automation/status";
import { commentSchedulerStatus, prepareCommentScheduler } from "@/automation/comment-scheduler";
import { prepareScheduleAccess, scheduleAccessStatus } from "@/automation/schedule-access";
import { commentHeartbeatKey } from "@/domain/comment-scheduler";
import { scheduleBeatKey, scheduleGrantKey } from "@/domain/schedule-key";
import { loadReadiness } from "@/data/readiness";
import { loadOwnedWorkerReadiness } from "@/data/worker-readiness";
import { WorkerReadiness } from "@/components/WorkerReadiness";
import { unresolvedDeliveryJobs, unresolvedMainPosts } from "@/data/delivery-health";
import { SCHEDULE_JOB } from "@/domain/scheduled-release";
import {GET as operatorHealth} from "@/app/api/automation/health/route";

let pg: PGlite, channelId: string, foreign: string, projectId: string, foreignProject: string;
beforeAll(async () => {
  pg = new PGlite();
  for (const name of ["0000_heavy_swarm.sql", "0001_outgoing_darkstar.sql", "0002_greedy_deathbird.sql"]) await pg.exec(await readFile(new URL(`../drizzle/${name}`, import.meta.url), "utf8"));
  state.db = drizzle(pg, { schema });
}, 30_000);
beforeEach(async () => {
  await pg.exec('TRUNCATE "user" CASCADE'); state.user = { id: "worker-owner" }; state.network.mockClear(); vi.stubGlobal("fetch", state.network);
  vi.stubEnv("CREATOR_AUTOMATION_MODE", "comments_only"); vi.stubEnv("CREATOR_AUTOMATION_PAUSED", "false"); vi.stubEnv("CREATOR_AUTOMATION_SECRET", "synthetic-only-not-a-real-secret-1234567890"); vi.stubEnv("CREATOR_SCHEDULES_ENABLED", "true");
  await state.db.insert(schema.users).values([{ id: "worker-owner", name: "Owner", email: "owner@example.test" }, { id: "worker-other", name: "Other", email: "other@example.test" }]);
  const rows = await state.db.insert(schema.channels).values([{ userId: "worker-owner", name: "My channel", dna: testDNA }, { userId: "worker-owner", name: "My unconnected channel", dna: testDNA }, { userId: "worker-other", name: "FOREIGN PRIVATE CHANNEL", dna: testDNA }]).returning();
  channelId = rows[0].id; foreign = rows[2].id;
  const projects = await state.db.insert(schema.projects).values([{ channelId, title: "Owned video", originalIdea: "Synthetic test only", nextAction: "Review" }, { channelId: foreign, title: "Foreign video", originalIdea: "Synthetic test only", nextAction: "Review" }]).returning();
  [projectId, foreignProject] = projects.map(row => row.id);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(async () => { await pg.close(); });
async function beat(channel: string, kind: "comments" | "posting", extra: Record<string, unknown> = {}) {
  await state.db.insert(schema.jobs).values({ type: "synthetic_heartbeat", status: "connected", idempotencyKey: kind === "comments" ? commentHeartbeatKey(channel) : scheduleBeatKey(channel), input: {}, output: { channelId: channel, scope: kind === "comments" ? "comments_only" : "schedules_v1", completedAt: new Date().toISOString(), ...extra } });
}
async function comments(channel = channelId, owner = "worker-owner") { await prepareCommentScheduler(owner, channel); await beat(channel, "comments"); }

it("a channel comment worker never unlocks scheduled publishing or an unrelated project", async () => {
  await comments(); expect(await replySchedulerAvailable()).toBe(true); expect(await replySchedulerAvailable(projectId)).toBe(true); expect(await schedulerAvailable()).toBe(false); expect((await scheduleAccessStatus(channelId)).ready).toBe(false); expect(await replySchedulerAvailable(foreignProject)).toBe(false);
});
it("an old global worker cannot unlock a channel's comments", async () => {
  await state.db.insert(schema.jobs).values({ type: "legacy", status: "connected", idempotencyKey: "creator-automation-heartbeat", input: {}, output: { scope: "comments_only", completedAt: new Date().toISOString() } });
  expect(await replySchedulerAvailable()).toBe(false); expect(await replySchedulerAvailable(projectId)).toBe(false);
});
it("does not trust receipts or stale completions", async () => {
  await prepareCommentScheduler("worker-owner", channelId); await beat(channelId, "comments", { completedAt: null, acceptedAt: new Date().toISOString() });
  expect(await replySchedulerAvailable(projectId)).toBe(false);
  await state.db.update(schema.jobs).set({ output: { channelId, scope: "comments_only", completedAt: new Date(Date.now() - 16 * 60_000).toISOString() } }).where(eq(schema.jobs.idempotencyKey, commentHeartbeatKey(channelId)));
  expect(await replySchedulerAvailable(projectId)).toBe(false);
});
it("pause and missing credentials override fresh saved evidence", async () => {
  await comments(); await prepareScheduleAccess("worker-owner", channelId); await beat(channelId, "posting");
  for (const [key, value] of [["CREATOR_AUTOMATION_PAUSED", "true"], ["CREATOR_AUTOMATION_SECRET", ""]]) {
    vi.stubEnv(key, value); expect(await replySchedulerAvailable(projectId)).toBe(false); expect((await commentSchedulerStatus(channelId)).ready).toBe(false); expect((await scheduleAccessStatus(channelId)).ready).toBe(false); vi.stubEnv("CREATOR_AUTOMATION_PAUSED", "false");
  }
});
it("requires an enabled grant rather than a leftover heartbeat", async () => {
  await beat(channelId, "comments"); expect((await commentSchedulerStatus(channelId)).ready).toBe(false);
  await prepareCommentScheduler("worker-owner", channelId); expect((await commentSchedulerStatus(channelId)).ready).toBe(true);
  await state.db.update(schema.jobs).set({ status: "disabled" }).where(eq(schema.jobs.idempotencyKey, `comments-scheduler:${channelId}`));
  expect((await commentSchedulerStatus(channelId)).ready).toBe(false); expect(await replySchedulerAvailable(projectId)).toBe(false);
});
it("does not trust another channel or purpose in a heartbeat", async () => {
  await prepareCommentScheduler("worker-owner", channelId); await beat(channelId, "comments", { channelId: foreign });
  expect(await commentSchedulerStatus(channelId)).toMatchObject({ ready: false, lastCompletedAt: null });
  await prepareScheduleAccess("worker-owner", channelId); await beat(channelId, "posting", { scope: "comments_only" });
  expect(await scheduleAccessStatus(channelId)).toMatchObject({ ready: false, lastCompletedAt: null });
});
it("isolates signed-out and foreign-channel health", async () => {
  await comments(foreign, "worker-other"); expect(await replySchedulerAvailable()).toBe(false);
  const owned = await loadOwnedWorkerReadiness("worker-owner"); expect(owned).toHaveLength(2); expect(JSON.stringify(owned)).not.toContain("FOREIGN PRIVATE CHANNEL"); expect(owned.every(item => !item.comments.ready)).toBe(true);
  state.user = null; expect(await replySchedulerAvailable()).toBe(false); expect(await replySchedulerAvailable(projectId)).toBe(false);
});
it("checks current owner binding after ownership changes", async () => {
  await comments(); await prepareScheduleAccess("worker-owner", channelId); await beat(channelId, "posting");
  await state.db.update(schema.channels).set({ userId: "worker-other" }).where(eq(schema.channels.id, channelId));
  expect((await commentSchedulerStatus(channelId)).ready).toBe(false); expect((await scheduleAccessStatus(channelId)).ready).toBe(false);
});
it("keeps posting health separate and respects its feature switch and revocation", async () => {
  await prepareScheduleAccess("worker-owner", channelId); await beat(channelId, "posting");
  expect((await scheduleAccessStatus(channelId)).ready).toBe(true); expect(await replySchedulerAvailable(projectId)).toBe(false);
  vi.stubEnv("CREATOR_SCHEDULES_ENABLED", "false"); expect((await scheduleAccessStatus(channelId)).ready).toBe(false); vi.stubEnv("CREATOR_SCHEDULES_ENABLED", "true");
  await state.db.update(schema.jobs).set({ status: "disabled" }).where(eq(schema.jobs.idempotencyKey, scheduleGrantKey(channelId)));
  expect((await scheduleAccessStatus(channelId)).ready).toBe(false);
});
it("the real loader renders healthy comments and unfinished posting independently without network access", async () => {
  await comments(); const loaded = await loadReadiness(); if (!loaded?.available) throw new Error("Readiness did not load");
  expect(loaded.workers.find(item => item.channelId === channelId)?.comments.ready).toBe(true);
  const html = renderToStaticMarkup(createElement(WorkerReadiness, { workers: loaded.workers }));
  expect(html).toContain("Comment checks running"); expect(html).toContain("Connect the free posting scheduler once"); expect(html).toContain("healthy comment worker cannot publish"); expect(html).not.toContain("FOREIGN PRIVATE CHANNEL"); expect(html).not.toContain("cc_comments_v1."); expect(html).not.toContain("nonce"); expect(state.network).not.toHaveBeenCalled();
});
it("surfaces missed/stalled schedules but not future processing or unrelated failures without changing any queue", async () => {
  const old = new Date(Date.now() - 30 * 60_000), future = new Date(Date.now() + 60 * 60_000).toISOString(), past = new Date(Date.now() - 20 * 60_000).toISOString();
  for (const [key, type, status, publishAt, updatedAt] of [
    ["missed", SCHEDULE_JOB, "missed", past, old], ["stalled-upload", SCHEDULE_JOB, "preparing", future, old], ["late-processing", SCHEDULE_JOB, "processing", past, old], ["future-processing", SCHEDULE_JOB, "processing", future, old], ["cancelled", SCHEDULE_JOB, "cancelled", past, old], ["unrelated-error", "research", "failed", past, old], ["old-uncertain", "post_reply", "needs_review", past, old], ["fresh-check", SCHEDULE_JOB, "checking", past, new Date()],
  ] as const) await state.db.insert(schema.jobs).values({ projectId, type, status, idempotencyKey: key, input: { publishAt }, updatedAt });
  const before = await state.db.select().from(schema.jobs);
  expect((await state.db.select().from(schema.jobs).where(unresolvedDeliveryJobs())).map(row => row.idempotencyKey).sort()).toEqual(["late-processing", "missed", "old-uncertain", "stalled-upload"]);
  expect(await state.db.select().from(schema.jobs)).toEqual(before); expect(state.network).not.toHaveBeenCalled();
});
it("detects overdue main schedules without flagging future native schedules", async () => {
  const old = new Date(Date.now() - 30 * 60_000);
  await state.db.insert(schema.publications).values([{ projectId, platform: "youtube", package: testPlan.packages[0], status: "scheduled", scheduledFor: new Date(Date.now() - 20 * 60_000), updatedAt: old }, { projectId, platform: "facebook", package: testPlan.packages[0], status: "scheduled_native_pending", scheduledFor: new Date(Date.now() + 60 * 60_000), updatedAt: old }]);
  expect((await state.db.select().from(schema.publications).where(unresolvedMainPosts())).map(row => row.platform)).toEqual(["youtube"]);
});
it("the protected operator probe uses real scoped completions rather than the absent legacy heartbeat",async()=>{
 await comments();const response=await operatorHealth(new Request("https://example.test/api/automation/health",{headers:{authorization:`Bearer ${process.env.CREATOR_AUTOMATION_SECRET}`}}));const body=await response.json();expect(response.status).toBe(200);expect(body).toMatchObject({heartbeatFresh:true,workers:{comments:{configured:1,ready:1},posting:{configured:0,ready:0}},alerts:[]});expect(JSON.stringify(body)).not.toContain(channelId);expect(JSON.stringify(body)).not.toContain("nonce");expect(state.network).not.toHaveBeenCalled();
});
it("the operator probe reports an unfinished posting connection without calling healthy comments broken",async()=>{
 await comments();await prepareScheduleAccess("worker-owner",channelId);const response=await operatorHealth(new Request("https://example.test/api/automation/health",{headers:{authorization:`Bearer ${process.env.CREATOR_AUTOMATION_SECRET}`}}));expect(response.status).toBe(503);expect(await response.json()).toMatchObject({workers:{comments:{configured:1,ready:1},posting:{configured:1,ready:0}},alerts:["POSTING_WORKER_UNAVAILABLE"]});
});
