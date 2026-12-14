import { and, desc, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import type { db } from "@/db/client";
import { artifacts, channels, projects, publications } from "@/db/schema";
import { isProjectId } from "@/domain/project-id";
import type { Stage } from "@/domain/workflow";
import { publishingSource } from "@/domain/publishing-source";
import { mediaMatchesPlan } from "@/domain/media-approval";

export type HomeProjectSelection = {
  id: string;
  title: string;
  stage: Stage;
  nextAction: string;
  direct: boolean;
  selectionType: "selected" | "in_progress" | "recent";
  hasPlan: boolean;
  planApproved: boolean;
  hasVideo: boolean;
  publishedCount: number;
  scheduledCount: number;
};

/**
 * Historical query preserved for backwards compatibility with tests and direct queries.
 */
export function latestHomeProjectQuery(database: Pick<typeof db, "select">, channelId: string) {
  return database
    .select({
      ...getTableColumns(projects),
      direct: sql<boolean>`exists(select 1 from ${artifacts} where ${artifacts.projectId}=${projects.id} and ${artifacts.kind}='direct_upload_brief')`,
    })
    .from(projects)
    .innerJoin(channels, eq(projects.channelId, channels.id))
    .where(eq(projects.channelId, channelId))
    .orderBy(desc(projects.updatedAt))
    .limit(1);
}

/**
 * Resolves the creator's active project for Home:
 * 1. If requestedProjectId is provided and valid, verify channel ownership.
 * 2. If not requested, prioritize an active in-progress mission (plan, edit, publish).
 * 3. Fallback to the most recently updated project (honestly labeled "recent").
 * 4. Augment with genuine plan/video/publication state so the UI reflects reality.
 */
export async function resolveHomeActiveProject(
  database: typeof db,
  channelId: string,
  requestedProjectId?: string | null
): Promise<HomeProjectSelection | null> {
  let projectRow: {
    id: string;
    title: string;
    stage: Stage;
    nextAction: string;
    direct: boolean;
  } | null = null;
  let selectionType: "selected" | "in_progress" | "recent" = "recent";

  // 1. Explicitly requested project check (with channel ownership boundary)
  if (requestedProjectId && isProjectId(requestedProjectId)) {
    const [explicit] = await database
      .select({
        id: projects.id,
        title: projects.title,
        stage: projects.stage,
        nextAction: projects.nextAction,
        direct: sql<boolean>`exists(select 1 from ${artifacts} where ${artifacts.projectId}=${projects.id} and ${artifacts.kind}='direct_upload_brief')`,
      })
      .from(projects)
      .where(and(eq(projects.id, requestedProjectId), eq(projects.channelId, channelId)))
      .limit(1);

    if (explicit) {
      projectRow = explicit;
      selectionType = "selected";
    }
  }

  // 2. If no valid explicit selection, check for an in-progress mission (plan, edit, publish)
  if (!projectRow) {
    const [inProgress] = await database
      .select({
        id: projects.id,
        title: projects.title,
        stage: projects.stage,
        nextAction: projects.nextAction,
        direct: sql<boolean>`exists(select 1 from ${artifacts} where ${artifacts.projectId}=${projects.id} and ${artifacts.kind}='direct_upload_brief')`,
      })
      .from(projects)
      .where(
        and(
          eq(projects.channelId, channelId),
          inArray(projects.stage, ["plan", "edit", "publish"])
        )
      )
      .orderBy(desc(projects.updatedAt))
      .limit(1);

    if (inProgress) {
      projectRow = inProgress;
      selectionType = "in_progress";
    }
  }

  // 3. Fallback to latest updated project
  if (!projectRow) {
    const [recent] = await latestHomeProjectQuery(database, channelId);
    if (recent) {
      projectRow = {
        id: recent.id,
        title: recent.title,
        stage: recent.stage,
        nextAction: recent.nextAction,
        direct: Boolean(recent.direct),
      };
      selectionType = "recent";
    }
  }

  if (!projectRow) return null;

  // 4. Augment with genuine artifact and publication state
  const [artifactRows, pubRows] = await Promise.all([
    database
      .select()
      .from(artifacts)
      .where(eq(artifacts.projectId, projectRow.id))
      .orderBy(desc(artifacts.revision)),
    database
      .select({ status: publications.status })
      .from(publications)
      .where(eq(publications.projectId, projectRow.id)),
  ]);

  const source = publishingSource(artifactRows);
  const hasPlan = Boolean(source);
  const planApproved = Boolean(source?.approved);
  const finalVideo = artifactRows.find(
    (item) => item.kind === "final_video" && mediaMatchesPlan(item, source)
  );
  const hasVideo = Boolean(finalVideo);
  const publishedCount = pubRows.filter((p) => p.status === "published").length;
  const scheduledCount = pubRows.filter((p) => p.status === "scheduled").length;

  return {
    ...projectRow,
    selectionType,
    hasPlan,
    planApproved,
    hasVideo,
    publishedCount,
    scheduledCount,
  };
}
