import "server-only";import {isProjectId} from "@/domain/project-id";

import { and, desc, eq, inArray } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, comments, jobs, performanceSnapshots, projects, publications } from "@/db/schema";
import { readSafeLearningReview } from "@/domain/learning";
import {readSyncReport} from "@/domain/insight-sync";
import {confirmedCreatorReplies} from "@/domain/creator-replies";
import { currentUser } from "@/lib/current-user";
import {subscriptionMode} from "@/assistant/state";

export async function loadPublishedInsightProjects(){
 if(!databaseConfigured)return[];const user=await currentUser();if(!user)return[];
 const rows=await db.select({id:projects.id,title:projects.title}).from(projects)
 .innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id)))
 .innerJoin(publications,and(eq(publications.projectId,projects.id),eq(publications.status,"published")))
 .orderBy(desc(projects.updatedAt)).limit(200);
 const seen=new Set<string>();return rows.filter(row=>{if(seen.has(row.id))return false;seen.add(row.id);return true;});
}

export async function loadInsights(projectId?: string) {
  if (!databaseConfigured || !isProjectId(projectId)) return null;
  const user = await currentUser();
  if (!user) return null;
  const [project] = await db.select({ id: projects.id, title: projects.title, stage: projects.stage }).from(projects)
    .innerJoin(channels, and(eq(projects.channelId, channels.id), eq(channels.userId, user.id)))
    .where(eq(projects.id, projectId)).limit(1);
  if (!project) return null;
  const posts = await db.select().from(publications).where(eq(publications.projectId, project.id));
  const ids = posts.map(item => item.id);
  const rawComments = ids.length ? await db.select().from(comments).where(inArray(comments.publicationId, ids)).orderBy(desc(comments.priority), desc(comments.postedAt)) : [];
  const platformByPost = new Map(posts.map(item => [item.id, item.platform]));
  const replyJobs=await db.select({key:jobs.idempotencyKey,status:jobs.status,output:jobs.output}).from(jobs).where(and(eq(jobs.projectId,project.id),eq(jobs.type,"post_reply")));
  const replyStates=new Map(replyJobs.map(item=>[item.key,item.status]));
  const creatorReplies=confirmedCreatorReplies(replyJobs);
  const discussion = rawComments.filter(item=>!creatorReplies.has(`${platformByPost.get(item.publicationId)}:${item.externalCommentId}`)).map(item => ({ ...item,postUrl:posts.find(post=>post.id===item.publicationId)?.externalUrl, replyStatus:replyStates.get(`reply:${item.id}`), platform: platformByPost.get(item.publicationId) ?? "unknown" }));
  const rawSnapshots = ids.length ? await db.select().from(performanceSnapshots).where(inArray(performanceSnapshots.publicationId, ids)).orderBy(desc(performanceSnapshots.capturedAt)) : [];
  const snapshots = rawSnapshots.map(item => ({
    ...item,
    platform: platformByPost.get(item.publicationId) ?? "unknown",
  }));
  const [learningArtifact] = await db.select({ payload: artifacts.payload }).from(artifacts).where(and(eq(artifacts.projectId, project.id), eq(artifacts.kind, "learning_review"))).orderBy(desc(artifacts.revision)).limit(1);
  const statusRows=await db.select({type:jobs.type,output:jobs.output}).from(jobs).where(and(eq(jobs.projectId,project.id),inArray(jobs.type,["comment_sync_status","analytics_sync_status"])));
  return { project, posts, comments: discussion, snapshots,nativeMode:await subscriptionMode(user.id), learning:readSafeLearningReview(learningArtifact?.payload),commentSync:readSyncReport(statusRows.find(item=>item.type==="comment_sync_status")?.output),analyticsSync:readSyncReport(statusRows.find(item=>item.type==="analytics_sync_status")?.output) };
}
