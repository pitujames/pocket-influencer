import "server-only";import {isProjectId} from "@/domain/project-id";
import { and, desc, eq } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, jobs, projects, publications } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import {creatorPlanSchema} from "@/domain/creator-plan";
import { masterPlanSchema } from "@/domain/plan-schema";
import { mediaMatchesPlan } from "@/domain/media-approval";
import { publishingSource,publishingBundle } from "@/domain/publishing-source";
import {destinationSummary,mediaChangesLocked} from "@/domain/video-renditions";

export async function loadEditWorkspace(projectId?: string) {
  if (!databaseConfigured || !isProjectId(projectId)) return null;
  const user = await currentUser();
  if (!user) return null;
  const [owned] = await db.select({ project: projects }).from(projects)
    .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, user.id)))
    .where(eq(projects.id, projectId)).limit(1);
  if (!owned) return null;
  const artifactsForProject = await db.select().from(artifacts).where(eq(artifacts.projectId, projectId)).orderBy(desc(artifacts.revision));
  const latestPlan = publishingSource(artifactsForProject);
  const bundle=publishingBundle(artifactsForProject);
  const [posts,work]=await Promise.all([db.select({status:publications.status}).from(publications).where(eq(publications.projectId,projectId)),db.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,projectId))]);
  const finalVideo = artifactsForProject.find(item => item.kind === "final_video" && mediaMatchesPlan(item,latestPlan));
  const parsedPlan = masterPlanSchema.safeParse(latestPlan?.payload);
  const creator=latestPlan?.kind==="creator_plan"&&latestPlan.approved?creatorPlanSchema.safeParse(latestPlan.payload):null;
  return {
    project: owned.project,
    direct: latestPlan?.kind === "direct_upload_brief",
    artifactId: latestPlan?.id,
    baseVideoId:bundle?.video?.id,
    mediaRevision:bundle?.renditionRevision??0,
    mediaDestinations:bundle?destinationSummary(bundle.videos):[],
    mediaLocked:mediaChangesLocked(posts,work),
    unattachedRenditions:artifactsForProject.filter(item=>item.kind==="video_rendition"&&!item.approved).length,
    creatorPlan:creator?.success?creator.data:null,
    plan: parsedPlan.success ? parsedPlan.data : null,
    planApproved: Boolean(latestPlan?.approved),
    videoAttached: Boolean(finalVideo),
    videoNeedsReview: !finalVideo && artifactsForProject.some(item=>item.kind==="final_video"),
    videoName: finalVideo?.payload && typeof finalVideo.payload === "object" && "pathname" in finalVideo.payload
      ? String(finalVideo.payload.pathname).split("/").at(-1)?.replace(/-[a-zA-Z0-9]+(?=\.[^.]+$)/, "")
      : undefined,
  };
}
