"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, databaseConfigured } from "@/db/client";
import { channels, projects } from "@/db/schema";
import { currentUser } from "@/lib/current-user";

export type DeleteProjectResult = { ok: true; projectId: string } | { ok: false; error: string };

export async function deleteProjectAction(projectId: string): Promise<DeleteProjectResult> {
  if (!databaseConfigured) return { ok: false, error: "Workspace storage is not available." };
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to manage projects." };
    const [channel] = await db.select({ id: channels.id }).from(channels).where(eq(channels.userId, user.id)).limit(1);
    if (!channel) return { ok: false, error: "Channel not found." };

    const [project] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.channelId, channel.id)))
      .limit(1);

    if (!project) return { ok: false, error: "Project not found or not owned by you." };

    await db.delete(projects).where(and(eq(projects.id, projectId), eq(projects.channelId, channel.id)));

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    return { ok: true, projectId };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Project could not be deleted." };
  }
}
