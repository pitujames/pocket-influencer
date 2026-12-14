"use server";
import {and,desc,eq} from "drizzle-orm";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {publishingBundle} from "@/domain/publishing-source";
import {videoReplyInputSchema} from "@/domain/video-replies";

export async function saveVideoReplyContextAction(input:unknown){
 const user=await currentUser(),parsed=videoReplyInputSchema.safeParse(input);
 if(!databaseConfigured||!user)return {ok:false,error:"Sign in first."};
 if(!parsed.success)return {ok:false,error:parsed.error.issues[0]?.message??"Confirm the actual public venue and Google Maps link."};
 const result=await db.transaction(async tx=>{
  const [owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
  if(!owned)return {ok:false,error:"Project unavailable."};
  await tx.select({id:projects.id}).from(projects).where(eq(projects.id,owned.id)).for("update");
  if(!parsed.data.enabled){
   await tx.update(jobs).set({status:"disabled",updatedAt:new Date()}).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"video_reply_context"),eq(jobs.idempotencyKey,`reply-context:${owned.id}`)));
   return {ok:true,message:"Automatic venue replies disabled for this video."};
  }
  const bundle=publishingBundle(await tx.select().from(artifacts).where(eq(artifacts.projectId,owned.id)).orderBy(desc(artifacts.revision)));
  if(!bundle?.reviewed||!bundle.video)return {ok:false,error:"Approve the finished video and publishing copy before confirming its venue."};
  const context={enabled:true,confirmed:true,venueName:parsed.data.venueName,mapsUrl:parsed.data.mapsUrl,sourceId:bundle.source.id,videoArtifactId:bundle.video.id};
  await tx.insert(jobs).values({projectId:owned.id,type:"video_reply_context",status:"enabled",idempotencyKey:`reply-context:${owned.id}`,input:context}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{input:context,status:"enabled",updatedAt:new Date()}});
  return {ok:true,message:"Verified venue saved for this video only. Simple location questions can receive this exact link when auto replies are enabled."};
 });
 revalidatePath("/engage");revalidatePath("/publish");return result;
}
