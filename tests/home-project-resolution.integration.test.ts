import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import { testDNA } from "./fixtures/crew-plan";

const state = vi.hoisted(() => ({
  db: null as unknown as PgliteDatabase<typeof schema>,
  user: null as null | { id: string; email: string; name: string },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
  databaseConfigured: true,
}));
vi.mock("@/lib/current-user", () => ({
  currentUser: async () => state.user,
}));

import { resolveHomeActiveProject } from "@/data/home-query";
import { loadHome } from "@/data/home";

let pg: PGlite;
const userA = { id: "user-a-uuid", email: "usera@example.test", name: "User A" };
const userB = { id: "user-b-uuid", email: "userb@example.test", name: "User B" };

let channelAId: string;
let channelBId: string;
let projectAInProgress: string;
let projectARecentIdea: string;
let projectBForeign: string;

beforeAll(async () => {
  pg = new PGlite();
  for (const file of [
    "0000_heavy_swarm.sql",
    "0001_outgoing_darkstar.sql",
    "0002_greedy_deathbird.sql",
  ]) {
    await pg.exec(
      await readFile(new URL(`../drizzle/${file}`, import.meta.url), "utf8")
    );
  }
  state.db = drizzle(pg, { schema });
}, 30_000);

beforeEach(async () => {
  await pg.exec('TRUNCATE "user" CASCADE');
  state.user = userA;

  await state.db.insert(schema.users).values([userA, userB]);

  const [channelA] = await state.db
    .insert(schema.channels)
    .values({
      userId: userA.id,
      name: "User A Channel",
      dna: testDNA,
    })
    .returning();
  channelAId = channelA.id;

  const [channelB] = await state.db
    .insert(schema.channels)
    .values({
      userId: userB.id,
      name: "User B Channel",
      dna: testDNA,
    })
    .returning();
  channelBId = channelB.id;

  // Project A1: In-progress mission in "plan" stage with master plan
  const [pA1] = await state.db
    .insert(schema.projects)
    .values({
      channelId: channelAId,
      title: "Active Challenge Video",
      stage: "plan",
      originalIdea: "Spicy food face-off",
      nextAction: "Review call-sheet and record hook",
      updatedAt: new Date(Date.now() - 3600_000), // 1 hour ago
    })
    .returning();
  projectAInProgress = pA1.id;

  // Add approved master plan artifact for pA1
  await state.db.insert(schema.artifacts).values({
    projectId: projectAInProgress,
    kind: "master_plan",
    revision: 1,
    approved: true,
    payload: { title: "Spicy food face-off" },
  });

  // Project A2: An older idea updated very recently (e.g. background test touch)
  const [pA2] = await state.db
    .insert(schema.projects)
    .values({
      channelId: channelAId,
      title: "Recently Touched Rough Idea",
      stage: "idea",
      originalIdea: "Random brainstorm",
      nextAction: "Pick an angle",
      updatedAt: new Date(Date.now()), // Just now
    })
    .returning();
  projectARecentIdea = pA2.id;

  // Project B: Belongs to User B (foreign)
  const [pB] = await state.db
    .insert(schema.projects)
    .values({
      channelId: channelBId,
      title: "User B Secret Project",
      stage: "edit",
      originalIdea: "Private concept",
      nextAction: "Export final video",
    })
    .returning();
  projectBForeign = pB.id;
});

afterAll(async () => {
  await pg?.close();
});

describe("Home Project Resolution & Ownership Enforcement", () => {
  it("prioritizes an in-progress mission over a recently touched idea when no project is requested", async () => {
    const resolved = await resolveHomeActiveProject(state.db as any, channelAId);

    expect(resolved).not.toBeNull();
    expect(resolved?.id).toBe(projectAInProgress);
    expect(resolved?.title).toBe("Active Challenge Video");
    expect(resolved?.stage).toBe("plan");
    expect(resolved?.selectionType).toBe("in_progress");
    expect(resolved?.hasPlan).toBe(true);
    expect(resolved?.planApproved).toBe(true);
  });

  it("selects explicitly requested project when owned and marks it 'selected'", async () => {
    const resolved = await resolveHomeActiveProject(
      state.db as any,
      channelAId,
      projectARecentIdea
    );

    expect(resolved).not.toBeNull();
    expect(resolved?.id).toBe(projectARecentIdea);
    expect(resolved?.title).toBe("Recently Touched Rough Idea");
    expect(resolved?.selectionType).toBe("selected");
    expect(resolved?.hasPlan).toBe(false);
  });

  it("rejects foreign project identifiers and falls back safely to owned project without leaking data", async () => {
    // User A requests User B's project ID
    const resolved = await resolveHomeActiveProject(
      state.db as any,
      channelAId,
      projectBForeign
    );

    expect(resolved).not.toBeNull();
    // Foreign project is rejected
    expect(resolved?.id).not.toBe(projectBForeign);
    // Falls back safely to User A's in-progress project
    expect(resolved?.id).toBe(projectAInProgress);
    expect(resolved?.title).toBe("Active Challenge Video");
  });

  it("handles malformed and non-existent project IDs gracefully", async () => {
    const malformed = await resolveHomeActiveProject(
      state.db as any,
      channelAId,
      "not-a-valid-uuid"
    );
    expect(malformed?.id).toBe(projectAInProgress);

    const nonExistent = await resolveHomeActiveProject(
      state.db as any,
      channelAId,
      "00000000-0000-0000-0000-000000000000"
    );
    expect(nonExistent?.id).toBe(projectAInProgress);
  });

  it("integrates with loadHome to return active project with genuine indicators", async () => {
    const homeData = await loadHome();

    expect(homeData.user?.id).toBe(userA.id);
    expect(homeData.channel?.id).toBe(channelAId);
    expect(homeData.activeProject).not.toBeNull();
    expect(homeData.activeProject?.id).toBe(projectAInProgress);
    expect(homeData.activeProject?.hasPlan).toBe(true);
    expect(homeData.activeProject?.planApproved).toBe(true);
  });
});
