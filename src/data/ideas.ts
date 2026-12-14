import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, projects } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import type { SelectedIdea } from "@/domain/idea-selection";

export async function loadSelectedIdeas(): Promise<SelectedIdea[]> {
  if (!databaseConfigured) return [];
  const user = await currentUser();
  if (!user) return [];
  const rows = await db.select({ project: projects, brief: artifacts.payload }).from(projects)
    .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, user.id)))
    .leftJoin(artifacts, and(eq(artifacts.projectId, projects.id), eq(artifacts.kind, "idea_brief"), eq(artifacts.revision, 1)))
    .orderBy(desc(projects.createdAt)).limit(100);
  return rows.map(({ project, brief }) => ({
    id: project.id, title: project.title, idea: project.originalIdea,
    stage: project.stage, nextAction: project.nextAction, deadline: project.deadline?.toISOString() ?? null,
    sourceKey: brief && "sourceKey" in brief && typeof brief.sourceKey === "string" ? brief.sourceKey : null,
  }));
}
