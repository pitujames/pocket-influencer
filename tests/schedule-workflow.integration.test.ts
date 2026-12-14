import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA} from "./fixtures/crew-plan";
import {scheduleTimes, SCHEDULE_JOB, SCHEDULE_SCOPE} from "@/domain/scheduled-release";

const state = vi.hoisted(() => ({
  db: null as unknown as PgliteDatabase<typeof schema>,
  user: null as null | { id: string; email: string; name: string },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/client", () => ({
  get db() { return state.db; },
  databaseConfigured: true,
}));
vi.mock("@/lib/current-user", () => ({
  currentUser: async () => state.user,
}));

import { cancelCloudScheduleAction } from "@/app/actions/cloud-schedule";

let pg: PGlite;
const userOwner = { id: "00000000-0000-4000-8000-000000000001", email: "tasteanddare@example.test", name: "Taste & Dare" };
const userForeign = { id: "00000000-0000-4000-8000-000000000002", email: "stranger@example.test", name: "Stranger" };

let channelId: string;
let projectId: string;
let publicationIgId: string;
let publicationYtId: string;
let jobIgId: string;
let jobYtId: string;

beforeAll(async () => {
  pg = new PGlite();
  for (const file of ["0000_heavy_swarm.sql", "0001_outgoing_darkstar.sql", "0002_greedy_deathbird.sql"]) {
    await pg.exec(await readFile(new URL(`../drizzle/${file}`, import.meta.url), "utf8"));
  }
  state.db = drizzle(pg, { schema });
}, 30_000);

beforeEach(async () => {
  await pg.exec('TRUNCATE "user" CASCADE');
  state.user = userOwner;

  await state.db.insert(schema.users).values([userOwner, userForeign]);

  const [channel] = await state.db.insert(schema.channels).values({
    userId: userOwner.id,
    name: "TASTE & DARE",
    dna: testDNA,
  }).returning();
  channelId = channel.id;

  const [project] = await state.db.insert(schema.projects).values({
    channelId,
    title: "Street food challenge Thane",
    originalIdea: "Street food challenge Thane",
    stage: "publish",
    nextAction: "Cloud preparation queued",
  }).returning();
  projectId = project.id;

  const samplePackage = {
    platform: "instagram" as const,
    title: "Instagram Challenge",
    caption: "Best challenge ever",
    hook: "Dish ka naam bola toh bill tera!",
    keywords: ["food"],
    hashtags: ["foodgame"],
    cta: "Comment below",
    sourceArtifactId: "00000000-0000-4000-8000-000000000099",
  };

  // Instagram publication & job (cloud-scheduled)
  const [pubIg] = await state.db.insert(schema.publications).values({
    projectId,
    platform: "instagram",
    status: "scheduled_pending",
    package: samplePackage,
    scheduledFor: new Date("2030-01-01T11:30:00.000Z"),
  }).returning();
  publicationIgId = pubIg.id;

  const [jobIg] = await state.db.insert(schema.jobs).values({
    projectId,
    type: SCHEDULE_JOB,
    status: "pending",
    idempotencyKey: `schedule-v1:${publicationIgId}:2030-01-01T11:30:00.000Z`,
    input: {
      scope: SCHEDULE_SCOPE,
      platform: "instagram",
      publicationId: publicationIgId,
      publishAt: "2030-01-01T11:30:00.000Z",
      prepareAt: "2030-01-01T11:00:00.000Z",
      readyBy: "2030-01-01T11:15:00.000Z",
    },
    output: { savedAt: new Date().toISOString() },
  }).returning();
  jobIgId = jobIg.id;

  // YouTube publication & job (native provider scheduled)
  const [pubYt] = await state.db.insert(schema.publications).values({
    projectId,
    platform: "youtube",
    status: "scheduled_pending",
    package: { ...samplePackage, platform: "youtube" },
    scheduledFor: new Date("2030-01-01T11:30:00.000Z"),
  }).returning();
  publicationYtId = pubYt.id;

  const [jobYt] = await state.db.insert(schema.jobs).values({
    projectId,
    type: SCHEDULE_JOB,
    status: "native_scheduled",
    idempotencyKey: `schedule-v1:${publicationYtId}:2030-01-01T11:30:00.000Z`,
    input: {
      scope: SCHEDULE_SCOPE,
      platform: "youtube",
      publicationId: publicationYtId,
      publishAt: "2030-01-01T11:30:00.000Z",
      prepareAt: "2030-01-01T11:00:00.000Z",
      readyBy: "2030-01-01T11:15:00.000Z",
    },
    output: {
      receipt: { id: "yt-native-receipt-id", kind: "native" },
    },
  }).returning();
  jobYtId = jobYt.id;
});

afterAll(async () => {
  await pg.close();
});

describe("Schedule workflow, IST/UTC conversion, and cancellation safety", () => {
  it("converts 5:00 PM IST to 11:30 AM UTC with T-15 readiness deadline", () => {
    const times = scheduleTimes("2030-01-01T17:00:00+05:30", Date.parse("2030-01-01T00:00:00Z"));
    expect(times.publishAt).toBe("2030-01-01T11:30:00.000Z");
    expect(times.prepareAt).toBe("2030-01-01T11:00:00.000Z");
    expect(times.readyBy).toBe("2030-01-01T11:15:00.000Z");
  });

  it("cancels an active cloud schedule, setting job to cancelled and reverting publication to draft", async () => {
    const result = await cancelCloudScheduleAction({
      projectId,
      platform: "instagram",
    });

    expect(result).toEqual({ ok: true });

    // Job must be cancelled
    const [job] = await state.db.select().from(schema.jobs).where(eq(schema.jobs.id, jobIgId));
    expect(job.status).toBe("cancelled");

    // Publication must be reverted to draft with scheduledFor cleared
    const [pub] = await state.db.select().from(schema.publications).where(eq(schema.publications.id, publicationIgId));
    expect(pub.status).toBe("draft");
    expect(pub.scheduledFor).toBeNull();
  });

  it("isolates platform failures: cancelling Instagram does not touch YouTube schedule", async () => {
    await cancelCloudScheduleAction({
      projectId,
      platform: "instagram",
    });

    // YouTube job and publication must remain completely intact
    const [ytJob] = await state.db.select().from(schema.jobs).where(eq(schema.jobs.id, jobYtId));
    expect(ytJob.status).toBe("native_scheduled");

    const [ytPub] = await state.db.select().from(schema.publications).where(eq(schema.publications.id, publicationYtId));
    expect(ytPub.status).toBe("scheduled_pending");
    expect(ytPub.scheduledFor?.toISOString()).toBe("2030-01-01T11:30:00.000Z");
  });

  it("refuses to cancel native schedule via cloud API, directing to provider Studio/Planner", async () => {
    const result = await cancelCloudScheduleAction({
      projectId,
      platform: "youtube",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain("platform holds this schedule");

    // YouTube job remains native_scheduled
    const [ytJob] = await state.db.select().from(schema.jobs).where(eq(schema.jobs.id, jobYtId));
    expect(ytJob.status).toBe("native_scheduled");
  });

  it("rejects cancellation attempts from a foreign user", async () => {
    state.user = userForeign;

    const result = await cancelCloudScheduleAction({
      projectId,
      platform: "instagram",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Project unavailable.");

    // Job remains pending
    const [job] = await state.db.select().from(schema.jobs).where(eq(schema.jobs.id, jobIgId));
    expect(job.status).toBe("pending");
  });
});
