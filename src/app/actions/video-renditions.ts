"use server";
import {and,eq} from "drizzle-orm";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {publishingBundle} from "@/domain/publishing-source";
import {mediaChangesLocked,renditionTargetsSchema} from "@/domain/video-renditions";

const requestSchema=z.object({projectId:z.string().uuid(),sourceId:z.string().uuid(),baseVideoId:z.string().uuid(),expectedRevision:z.number().int().nonnegative(),platforms:renditionTargetsSchema}).strict();
/** Explicitly restore the base for selected destinations; never mutates old uploads. */
export async function useBaseVideoAction(input:unknown){
  const parsed=requestSchema.safeParse(input),user=await currentUser();
  if(!parsed.success||!user||!databaseConfigured)return {ok:false as const,error:"Sign in and select the current project's destinations."};
  const value=parsed.data;
  const result=await db.transaction(async tx=>{
    const [owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,value.projectId)).for("update");
    if(!owned)return {ok:false as const,error:"Project unavailable."};
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,owned.id)),bundle=publishingBundle(found);
    const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,owned.id));
    const work=await tx.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,owned.id));
    if(mediaChangesLocked(posts,work))return {ok:false as const,error:"Delivery or scheduling has started. This project's video versions are locked."};
    if(!bundle?.video||bundle.source.id!==value.sourceId||bundle.video.id!==value.baseVideoId||bundle.renditionRevision!==value.expectedRevision)return {ok:false as const,error:"Video versions changed. Refresh and review the current mapping first."};
    const latest=Math.max(0,...found.filter(item=>item.kind==="video_rendition").map(item=>item.revision));
    await tx.insert(artifacts).values({projectId:owned.id,kind:"video_rendition",revision:latest+1,approved:true,payload:{sourceArtifactId:bundle.source.id,baseVideoArtifactId:bundle.video.id,platforms:value.platforms,mode:"base",label:"Base final video"}});
    await tx.update(projects).set({nextAction:"Review the destination versions and approve the release again",updatedAt:new Date()}).where(eq(projects.id,owned.id));
    return {ok:true as const};
  });
  revalidatePath("/edit");revalidatePath("/publish");return result;
}
