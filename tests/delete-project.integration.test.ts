import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import { testDNA } from "./fixtures/crew-plan";

const state = vi.hoisted(() => ({
  db: null as unknown as PgliteDatabase<typeof schema>,
  user: null as null | { id: string; email: string; name: string },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
  databaseConfigured: true,
}));
vi.mock("@/lib/current-user", () => ({
  currentUser: async () => state.user,
}));

import { deleteProjectAction } from "@/app/actions/delete-project";

let pg: PGlite;
const userA = { id: "user-a-uuid", email: "usera@example.test", name: "User A" };
const userB = { id: "user-b-uuid", email: "userb@example.test", name: "User B" };

let channelAId: string;
let channelBId: string;
let projectAId: string;
let projectBId: string;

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

afterAll(async () => {
  await pg?.close();
});

beforeEach(async () => {
  await state.db.delete(schema.publications);
  await state.db.delete(schema.artifacts);
  await state.db.delete(schema.projects);
  await state.db.delete(schema.channels);
  await state.db.delete(schema.users);

  await state.db.insert(schema.users).values([
    { id: userA.id, name: userA.name, email: userA.email },
    { id: userB.id, name: userB.name, email: userB.email },
  ]);

  const [chA] = await state.db
    .insert(schema.channels)
    .values({ userId: userA.id, name: "Channel A", dna: testDNA })
    .returning();
  channelAId = chA.id;

  const [chB] = await state.db
    .insert(schema.channels)
    .values({ userId: userB.id, name: "Channel B", dna: testDNA })
    .returning();
  channelBId = chB.id;

  const [pA] = await state.db
    .insert(schema.projects)
    .values({
      channelId: channelAId,
      title: "User A Test Project",
      originalIdea: "Delete me test",
      stage: "idea",
      nextAction: "Review",
    })
    .returning();
  projectAId = pA.id;

  // Insert artifact and publication for project A
  await state.db.insert(schema.artifacts).values({
    projectId: projectAId,
    kind: "idea_brief",
    revision: 1,
    payload: { brief: "testing cascade" },
  });

  await state.db.insert(schema.publications).values({
    projectId: projectAId,
    platform: "youtube",
    status: "draft",
    package: { title: "Draft", captions: "desc", tags: [] },
  });

  const [pB] = await state.db
    .insert(schema.projects)
    .values({
      channelId: channelBId,
      title: "User B Foreign Project",
      originalIdea: "Don't touch me",
      stage: "idea",
      nextAction: "Review",
    })
    .returning();
  projectBId = pB.id;
});

describe("deleteProjectAction", () => {
  it("rejects unauthenticated user", async () => {
    state.user = null;
    const res = await deleteProjectAction(projectAId);
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Sign in");
  });

  it("prevents user from deleting another channel's project", async () => {
    state.user = userA;
    const res = await deleteProjectAction(projectBId);
    expect(res.ok).toBe(false);
    expect(res.error).toContain("not found or not owned by you");

    // Verify project B still exists
    const [stillExists] = await state.db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, projectBId));
    expect(stillExists).toBeDefined();
  });

  it("deletes user's own project and cascades to artifacts and publications", async () => {
    state.user = userA;
    const res = await deleteProjectAction(projectAId);
    expect(res.ok).toBe(true);
    expect(res.projectId).toBe(projectAId);

    // Verify project row is deleted
    const [deletedProject] = await state.db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, projectAId));
    expect(deletedProject).toBeUndefined();

    // Verify artifacts are cascade deleted
    const artifacts = await state.db
      .select()
      .from(schema.artifacts)
      .where(eq(schema.artifacts.projectId, projectAId));
    expect(artifacts.length).toBe(0);

    // Verify publications are cascade deleted
    const publications = await state.db
      .select()
      .from(schema.publications)
      .where(eq(schema.publications.projectId, projectAId));
    expect(publications.length).toBe(0);
  });
});
