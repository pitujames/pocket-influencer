"use server";
import {and,desc,eq,inArray} from "drizzle-orm";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {publishingBundle} from "@/domain/publishing-source";
import {releaseApprovalSchema} from "@/domain/release";
import {releaseFingerprint} from "@/integrations/release-context";

export async function approveReleaseAction(input:unknown){
  const parsed=releaseApprovalSchema.safeParse(input),user=await currentUser();
  if(!user||!databaseConfigured||!parsed.success)return {ok:false as const,error:parsed.success?"Sign in first.":parsed.error.issues[0]?.message??"Check the release."};
  const value=parsed.data;
  const result=await db.transaction(async tx=>{
    const [owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,value.projectId)).for("update");
    if(!owned)return {ok:false as const,error:"Project unavailable."};
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,owned.id));
    const bundle=publishingBundle(found);
    const previous=found.filter(row=>row.kind==="release_approval").sort((a,b)=>b.revision-a.revision)[0];
    if(!bundle?.reviewed||!bundle.video||bundle.source.id!==value.sourceId||bundle.video.id!==value.videoId||bundle.copyId!==value.copyId||(previous?.id??null)!==value.expectedReleaseId||(value.mediaRevision??0)!==(bundle.renditionRevision??0))return {ok:false as const,error:"Video, destination versions, copy or release changed. Refresh and review again."};
    const active=await tx.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,owned.id),inArray(jobs.type,["release_story","requested_link_dm"]),inArray(jobs.status,["processing","confirmed","needs_review"])));
    if(active.length)return {ok:false as const,error:"Release delivery has started or needs review. Existing approval is locked."};
    const scheduled=await tx.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"scheduled_release_v1"),inArray(jobs.status,["pending","preparing","checking","processing","ready","publishing","native_scheduled","needs_review","missed","published"])));
    if(scheduled.length)return{ok:false as const,error:"This release has a cloud schedule. Cancel or resolve its original delivery before changing the approved release."};
    for(const destination of value.destinations){
      if(destination.story.mode!=="off"){
        const asset=found.find(row=>row.kind==="story_asset"&&row.approved&&row.payload&&"pathname" in row.payload&&row.payload.pathname===destination.story.assetPathname);
        const payload=asset?.payload as Record<string,unknown>|undefined;
        if(!payload||payload.sourceId!==value.sourceId||payload.videoId!==value.videoId||payload.copyId!==value.copyId||payload.platform!==destination.platform||payload.headline!==destination.story.headline||payload.message!==destination.story.message||payload.brand!==destination.story.brand)return {ok:false as const,error:"Prepare and upload the Story for this exact copy and video before approving."};
      }
      if(destination.requestedLinks&&destination.platform!=="instagram")return {ok:false as const,error:"Private requested-link delivery is currently available only for Instagram. Public link requests use the separate per-video reply control."};
    }
    if(previous){await tx.update(jobs).set({status:"cancelled",error:"Superseded by a newly reviewed release",updatedAt:new Date()}).where(and(eq(jobs.projectId,owned.id),inArray(jobs.type,["release_story","requested_link_dm"]),eq(jobs.status,"queued")));}
    const [release]=await tx.insert(artifacts).values({projectId:owned.id,kind:"release_approval",revision:(previous?.revision??0)+1,approved:true,payload:{sourceId:value.sourceId,videoId:value.videoId,copyId:value.copyId,fingerprint:releaseFingerprint(bundle),destinations:value.destinations,approvedAt:new Date().toISOString()}}).returning({id:artifacts.id});
    for(const destination of value.destinations)if(destination.story.mode!=="off")await tx.insert(jobs).values({projectId:owned.id,type:"release_story",status:"queued",idempotencyKey:`release-story:${release.id}:${destination.platform}`,input:{releaseId:release.id,platform:destination.platform},output:{phase:"waiting_for_public_post",history:[{status:"queued",at:new Date().toISOString()}]}}).onConflictDoNothing();
    await tx.insert(jobs).values({projectId:owned.id,type:"release_dm_policy",status:value.destinations.some(d=>d.platform==="instagram"&&d.requestedLinks)?"enabled":"disabled",idempotencyKey:`release-dm-policy:${release.id}`,input:{releaseId:release.id}});
    return {ok:true as const};
  });
  revalidatePath("/publish");return result;
}

export async function setRequestedLinksAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid(),releaseId:z.string().uuid(),enabled:z.boolean()}).safeParse(input),user=await currentUser();
  if(!parsed.success||!user||!databaseConfigured)return {ok:false as const,error:"Sign in and choose a release."};
  if(parsed.data.enabled&&process.env.CREATOR_ENABLE_REQUESTED_DMS!=="true")return {ok:false as const,error:"Messaging setup is unavailable."};
  const result=await db.transaction(async tx=>{
    const [owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).for("update");if(!owned)return {ok:false as const,error:"Project unavailable."};
    const [release]=await tx.select().from(artifacts).where(and(eq(artifacts.projectId,owned.id),eq(artifacts.kind,"release_approval"))).orderBy(desc(artifacts.revision)).limit(1);
    const config=releaseApprovalSchema.shape.destinations.safeParse(release?.payload&&"destinations" in release.payload?release.payload.destinations:null);
    if(release?.id!==parsed.data.releaseId||!config.success||!config.data.some(d=>d.platform==="instagram"&&d.requestedLinks))return {ok:false as const,error:"Approve requested-link delivery in this release first."};
    await tx.update(jobs).set({status:parsed.data.enabled?"enabled":"disabled",updatedAt:new Date()}).where(eq(jobs.idempotencyKey,`release-dm-policy:${release.id}`));
    if(!parsed.data.enabled)await tx.update(jobs).set({status:"manual_action_required",error:"Requested-link automation paused by creator",updatedAt:new Date()}).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"requested_link_dm"),eq(jobs.status,"queued")));
    return {ok:true as const};
  });revalidatePath("/publish");return result;
}

export async function markManualStoryAction(input:unknown){
  const value=z.object({projectId:z.string().uuid(),jobId:z.string().uuid()}).safeParse(input),user=await currentUser();
  if(!value.success||!user||!databaseConfigured)return {ok:false as const,error:"Sign in and select a delivery."};
  const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,value.data.projectId));
  if(!owned)return {ok:false as const,error:"Project unavailable."};
  const [job]=await db.select().from(jobs).where(and(eq(jobs.id,value.data.jobId),eq(jobs.projectId,owned.id),eq(jobs.type,"release_story"),eq(jobs.status,"manual_action_required")));
  if(!job)return {ok:false as const,error:"This Story is not awaiting a manual handoff."};
  // A creator report is not a provider confirmation.
  await db.update(jobs).set({output:{...job.output,creatorReportedCompleteAt:new Date().toISOString()},updatedAt:new Date()}).where(eq(jobs.id,job.id));
  revalidatePath("/publish");return {ok:true as const};
}
