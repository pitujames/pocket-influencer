"use server";
import { and,eq,inArray } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { artifacts,channels,jobs,projects,publications } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { schedulerAvailable,replySchedulerAvailable } from "@/automation/status";
import { loadOwnedPublishContext } from "@/integrations/publish-context";
import { youtubeSchedule } from "@/domain/publish-timing";
import { publishingBundle } from "@/domain/publishing-source";
import {hasReleaseApproval} from "@/integrations/release-context";
import {subscriptionMode} from "@/assistant/state";

export async function schedulePublicationAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid(),platform:z.enum(["instagram","facebook","threads"]),publishAt:z.string().datetime({offset:true})}).safeParse(input);const user=await currentUser();
  if(!user||!parsed.success)return {ok:false as const,error:"Sign in and choose a valid destination and time."};
  if(!await schedulerAvailable())return {ok:false as const,error:"Background scheduler is not connected or has stopped. Scheduling is disabled until its heartbeat is healthy."};
  let time:string;try{time=youtubeSchedule(parsed.data.publishAt)!;}catch{return {ok:false as const,error:"Choose a time at least 10 minutes from now."};}
  const context=await loadOwnedPublishContext(user.id,parsed.data.projectId,parsed.data.platform);if(!context)return {ok:false as const,error:"Approve your copy and upload the video first."};
  const result=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,context.project.id)).for("update");
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,context.project.id));const bundle=publishingBundle(found);
    if(!bundle?.reviewed||bundle.source.id!==context.sourceId||bundle.videos.find(item=>item.platform===parsed.data.platform)?.video?.id!==context.videoId||bundle.copyId!==context.copyId)return {ok:false as const,error:"The video or copy changed. Refresh before scheduling."};
    if(!hasReleaseApproval(bundle,found,parsed.data.platform))return {ok:false as const,error:"Approve this destination in your current release before scheduling."};
    const [post]=await tx.insert(publications).values({projectId:context.project.id,platform:parsed.data.platform,status:"queued",package:context.contentPackage,scheduledFor:new Date(time)}).onConflictDoUpdate({target:[publications.projectId,publications.platform],set:{status:"queued",package:context.contentPackage,scheduledFor:new Date(time),error:null,updatedAt:new Date()},setWhere:inArray(publications.status,["draft","failed"])}).returning({id:publications.id});
    if(!post)return {ok:false as const,error:"This destination is already scheduled, sending or published."};
    await tx.insert(jobs).values({projectId:context.project.id,type:"scheduled_publish",status:"pending",idempotencyKey:`schedule:${post.id}:${time}`,input:{publicationId:post.id,sourceId:context.sourceId,videoId:context.videoId,copyId:context.copyId}});
    await tx.update(projects).set({stage:"publish",nextAction:"Scheduled delivery queued; monitor its confirmation",updatedAt:new Date()}).where(eq(projects.id,context.project.id));
    return {ok:true as const,scheduledFor:time};
  });revalidatePath("/publish");return result;
}

export async function cancelScheduledPublicationAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid(),platform:z.enum(["instagram","facebook","threads"])}).safeParse(input);const user=await currentUser();if(!user||!parsed.success)return {ok:false as const,error:"Invalid request."};
  const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId));if(!owned)return {ok:false as const,error:"Project unavailable."};
  const result=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,owned.id)).for("update");
    const [post]=await tx.update(publications).set({status:"draft",scheduledFor:null,updatedAt:new Date()}).where(and(eq(publications.projectId,owned.id),eq(publications.platform,parsed.data.platform),eq(publications.status,"queued"))).returning({id:publications.id});
    if(!post)return {ok:false as const,error:"Delivery already started or no queued schedule exists."};
    const pending=await tx.select().from(jobs).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"scheduled_publish"),eq(jobs.status,"pending")));
    for(const job of pending)if(job.input.publicationId===post.id)await tx.update(jobs).set({status:"cancelled",updatedAt:new Date()}).where(eq(jobs.id,job.id));
    return {ok:true as const};
  });revalidatePath("/publish");return result;
}

export async function setAutoRepliesAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid(),enabled:z.boolean(),includeAI:z.boolean().default(false),includeSimpleThanks:z.boolean().default(false),includeExisting:z.boolean().default(false)}).safeParse(input);const user=await currentUser();if(!user||!parsed.success)return {ok:false as const,error:"Invalid request."};
  const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId));if(!owned)return {ok:false as const,error:"Project unavailable."};
  if(parsed.data.enabled&&!await replySchedulerAvailable(owned.id))return {ok:false as const,error:"Connect the background scheduler first. Manual reply drafts remain available."};
  if(parsed.data.enabled&&parsed.data.includeAI&&process.env.CREATOR_AUTOMATION_MODE==="comments_only")return {ok:false as const,error:"Comments-only delivery never calls a model API. Use no-model thank-you rules or private assistant drafts."};
  if(parsed.data.enabled&&parsed.data.includeAI&&await subscriptionMode(user.id))return {ok:false as const,error:"Subscription mode never calls a model API. Leave appreciation AI off to enable only approved location and episode-link replies."};
  const[existingPolicy]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,`auto-replies:${owned.id}`)).limit(1);
  if(existingPolicy?.input.commentSettings){if(parsed.data.enabled)return{ok:false as const,error:"Open Comments to review this video's platforms, reply text and end time before restarting."};await db.update(jobs).set({status:"disabled",updatedAt:new Date()}).where(eq(jobs.id,existingPolicy.id));revalidatePath("/comments");revalidatePath("/engage");return{ok:true as const};}
  const policyInput={userId:user.id,deliveryScope:"comments_v1",enabledAt:new Date(Date.now()-(parsed.data.includeExisting?7*24*60*60_000:0)).toISOString(),includeExisting:parsed.data.includeExisting,includeAI:parsed.data.enabled&&parsed.data.includeAI,includeSimpleThanks:parsed.data.enabled&&parsed.data.includeSimpleThanks};
  await db.insert(jobs).values({projectId:owned.id,type:"auto_reply_policy",status:parsed.data.enabled?"enabled":"disabled",idempotencyKey:`auto-replies:${owned.id}`,input:policyInput,output:{message:"Not run yet"}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:parsed.data.enabled?"enabled":"disabled",input:policyInput,updatedAt:new Date()}});
  revalidatePath("/engage");revalidatePath("/publish");return {ok:true as const};
}

