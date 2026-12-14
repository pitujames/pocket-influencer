"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, databaseConfigured } from "@/db/client";
import { aiConnections, artifacts, channels, jobs, projects, publications } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { directBriefSchema, publishingBundle, publishPackagesSchema } from "@/domain/publishing-source";
import {creatorPlanSchema} from "@/domain/creator-plan";
import { generateFinishedVideoCopy } from "@/ai/publish-copy";
import { aiFailureMessage } from "@/ai/failures";
import { isAIProvider } from "@/ai/providers";
import { decryptSecret } from "@/lib/crypto";
import {withGenerationLease} from "@/data/generation-lease";

export async function createDirectUploadAction(input:unknown) {
  const parsed=directBriefSchema.omit({language:true}).extend({requestId:z.string().uuid()}).safeParse(input);
  const user=await currentUser();
  if(!databaseConfigured||!user||!parsed.success)return {ok:false as const,error:"Sign in and add a title plus a description of what actually happens in the video (at least 20 characters)."};
  const [channel]=await db.select().from(channels).where(eq(channels.userId,user.id)).orderBy(desc(channels.updatedAt)).limit(1);
  if(!channel)return {ok:false as const,error:"Save your Channel DNA first so captions use your language and voice."};
  const projectId=await db.transaction(async tx=>{
    const key=`direct-upload:${user.id}:${parsed.data.requestId}`;
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
    const [existing]=await tx.select({projectId:jobs.projectId}).from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
    if(existing?.projectId)return existing.projectId;
    const [project]=await tx.insert(projects).values({channelId:channel.id,title:parsed.data.title,originalIdea:parsed.data.description,stage:"edit",nextAction:"Upload your finished video, then review publishing copy"}).returning({id:projects.id});
    await tx.insert(artifacts).values({projectId:project.id,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:parsed.data.title,description:parsed.data.description,language:channel.dna.languages[0]||"English"}});
    await tx.insert(jobs).values({projectId:project.id,type:"direct_upload_created",status:"completed",idempotencyKey:key,input:{}});
    return project.id;
  });
  revalidatePath("/","layout");
  return {ok:true as const,projectId};
}

async function owned(userId:string,projectId:string){
  const [row]=await db.select({project:projects,dna:channels.dna}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
  return row;
}

export async function generatePublishCopyAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid()}).safeParse(input);const user=await currentUser();
  if(!databaseConfigured||!user||!parsed.success)return {ok:false as const,error:"Sign in and select a project."};
  const row=await owned(user.id,parsed.data.projectId);if(!row)return {ok:false as const,error:"Project unavailable."};
  const found=await db.select().from(artifacts).where(eq(artifacts.projectId,row.project.id));
  const bundle=publishingBundle(found);if(!bundle?.video)return {ok:false as const,error:"Wait for your video upload to be confirmed first."};
  const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))return {ok:false as const,error:"Connect AI Brain to generate copy, or edit the starter copy manually below."};
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease({userId:user.id,scope:`project:${row.project.id}`,task:"publish_copy",projectId:row.project.id,expectedRevision:row.project.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  try{
    const planned=bundle.source.kind==="creator_plan"?creatorPlanSchema.safeParse(bundle.source.payload):null;
    const result=await generateFinishedVideoCopy({provider:brain.provider,key:decryptSecret(brain.encryptedKey),model:brain.model,dna:row.dna,description:bundle.direct?.description??row.project.originalIdea,sourceId:bundle.source.id,...(planned?.success?{creativeDirection:{hook:planned.data.hook,payoff:planned.data.payoff??"",posting:planned.data.posting??""}}:{})});
    return {ok:true as const,...result};
  }catch(error){return {ok:false as const,error:error instanceof Error&&error.message.startsWith("Copy quality:")?error.message:aiFailureMessage(error)};}
  });
}

export async function savePublishCopyAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid(),sourceArtifactId:z.string().uuid(),videoArtifactId:z.string().uuid(),copyId:z.string().uuid().nullable(),packages:publishPackagesSchema}).safeParse(input);
  const user=await currentUser();if(!databaseConfigured||!user||!parsed.success)return {ok:false as const,error:parsed.success?"Sign in first.":parsed.error.issues[0]?.message??"Check the publishing copy."};
  const row=await owned(user.id,parsed.data.projectId);if(!row)return {ok:false as const,error:"Project unavailable."};
  const result=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,row.project.id)).for("update");
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,row.project.id));const bundle=publishingBundle(found);
    if(!bundle?.video||bundle.source.id!==parsed.data.sourceArtifactId||bundle.video.id!==parsed.data.videoArtifactId||bundle.copyId!==parsed.data.copyId)return {ok:false as const,error:"This video or copy changed in another tab. Refresh before saving."};
    const posts=await tx.select().from(publications).where(eq(publications.projectId,row.project.id));
    if(posts.some(post=>!["draft","failed"].includes(post.status)))return {ok:false as const,error:"Copy is locked once delivery starts or is scheduled. Manage the existing post on its platform."};
    const latest=found.filter(item=>item.kind==="publish_copy").sort((a,b)=>b.revision-a.revision)[0];
    await tx.insert(artifacts).values({projectId:row.project.id,kind:"publish_copy",revision:(latest?.revision??0)+1,approved:true,payload:{sourceArtifactId:bundle.source.id,videoArtifactId:bundle.video.id,releaseReviewRequired:true,packages:parsed.data.packages.map(item=>({...item,sourceArtifactId:bundle.source.id}))}});
    return {ok:true as const};
  });revalidatePath("/publish");return result;
}
