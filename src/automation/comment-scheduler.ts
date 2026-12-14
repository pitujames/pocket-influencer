import"server-only";
import{and,eq}from"drizzle-orm";
import{randomUUID}from"node:crypto";
import{db}from"@/db/client";
import{channels,jobs}from"@/db/schema";
import{commentSchedulerKey,parseCommentSchedulerKey,commentHeartbeatKey}from"@/domain/comment-scheduler";
import{completedHeartbeat}from"@/domain/automation-health";
export async function prepareCommentScheduler(userId:string,channelId:string){
 const secret=process.env.CREATOR_AUTOMATION_SECRET??"";if(secret.length<32)throw new Error("Background key is not configured.");
 const[channel]=await db.select().from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).limit(1);if(!channel)throw new Error("Channel unavailable.");
 const nonce=await db.transaction(async tx=>{
  const[locked]=await tx.select({id:channels.id}).from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).for("update");if(!locked)throw new Error("Channel unavailable.");
  const key=`comments-scheduler:${channelId}`;const[row]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
  if(row?.status==="enabled"&&row.input.userId===userId&&typeof row.input.nonce==="string")return row.input.nonce;
  const nonce=randomUUID();await tx.insert(jobs).values({type:"comment_scheduler_access",status:"enabled",idempotencyKey:key,input:{userId,channelId,nonce}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"enabled",input:{userId,channelId,nonce},updatedAt:new Date()}});return nonce;
 });
 return{header:`Bearer ${commentSchedulerKey(channelId,nonce,secret)}`,url:"https://creatorcrew-studio.vercel.app/api/automation/comments/tick"};
}
export async function authenticateCommentScheduler(header:string|null){
 const parsed=parseCommentSchedulerKey(header,process.env.CREATOR_AUTOMATION_SECRET);if(!parsed)return null;
 const[row]=await db.select({job:jobs,userId:channels.userId}).from(jobs).innerJoin(channels,eq(channels.id,parsed.channelId)).where(and(eq(jobs.idempotencyKey,`comments-scheduler:${parsed.channelId}`),eq(jobs.type,"comment_scheduler_access"))).limit(1);
 return row?.job.status==="enabled"&&row.job.input.nonce===parsed.nonce&&row.job.input.channelId===parsed.channelId&&row.job.input.userId===row.userId?{channelId:parsed.channelId,userId:row.userId}:null;
}
export async function commentSchedulerStatus(channelId:string){
 const[[beat],[access]]=await Promise.all([
  db.select().from(jobs).where(eq(jobs.idempotencyKey,commentHeartbeatKey(channelId))).limit(1),
  db.select({grant:jobs,userId:channels.userId}).from(jobs).innerJoin(channels,eq(channels.id,channelId)).where(eq(jobs.idempotencyKey,`comments-scheduler:${channelId}`)).limit(1),
 ]);
 const grant=access?.grant;
 const verified=completedHeartbeat(beat)&&beat?.output?.scope==="comments_only"&&beat.output.channelId===channelId;
 const configured=grant?.type==="comment_scheduler_access"&&grant.status==="enabled"&&grant.input.channelId===channelId&&grant.input.userId===access?.userId;
 const credentialConfigured=(process.env.CREATOR_AUTOMATION_SECRET??"").length>=32;
 const paused=process.env.CREATOR_AUTOMATION_PAUSED==="true",mode=process.env.CREATOR_AUTOMATION_MODE==="comments_only";
 return{configured,paused,commentsOnly:mode,ready:!paused&&mode&&credentialConfigured&&configured&&verified,lastCompletedAt:beat?.output?.scope==="comments_only"&&beat.output.channelId===channelId&&typeof beat.output.completedAt==="string"?beat.output.completedAt:null,message:paused?"Background delivery is paused.":!mode?"Comments-only mode is required.":!credentialConfigured?"Background key is not configured.":!configured?"Connect this channel's comment scheduler.":verified?"Comment worker completion verified.":"Waiting for a completed scheduler run."};
}
