import "server-only";
import {replyPolicyActive} from "@/domain/comments-only";
import { and,eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { channels,comments,jobs,projects,publications } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { isProjectId } from "@/domain/project-id";
import {replyActivity} from "@/domain/reply-activity";
import { parseReplyChecks,replyPlatforms } from "@/domain/reply-status";
export async function loadAutoReplyPolicy(projectId?:string){
  if(!databaseConfigured||!isProjectId(projectId))return null;const user=await currentUser();if(!user)return null;
  const [row]=await db.select({status:jobs.status,input:jobs.input,output:jobs.output}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(and(eq(projects.id,projectId),eq(jobs.idempotencyKey,`auto-replies:${projectId}`))).limit(1);
  if(!row)return null;
  const confirmed=await db.select({platform:publications.platform}).from(comments).innerJoin(publications,eq(publications.id,comments.publicationId)).where(and(eq(publications.projectId,projectId),eq(comments.replied,true)));
  const deliveryCounts=Object.fromEntries(replyPlatforms.map(platform=>[platform,confirmed.filter(item=>item.platform===platform).length]));
  const receipts=await db.select({id:jobs.id,status:jobs.status,output:jobs.output,createdAt:jobs.createdAt,updatedAt:jobs.updatedAt}).from(jobs).where(and(eq(jobs.projectId,projectId),eq(jobs.type,"post_reply")));
  const activity=replyActivity(row.output,receipts);
  return {activity,enabled:row.status==="enabled"&&replyPolicyActive(row.input),includeAI:row.input?.includeAI===true,includeSimpleThanks:row.input?.includeSimpleThanks===true,message:typeof row.output?.message==="string"?row.output.message:undefined,checks:parseReplyChecks(row.output?.checks),confirmedReplies:activity.confirmed,deliveryCounts:activity.byPlatform};
}

