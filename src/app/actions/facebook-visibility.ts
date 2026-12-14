"use server";
import {z} from "zod";
import {and,eq,inArray} from "drizzle-orm";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {channels,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {connectedPlatformToken} from "@/integrations/publish-context";
import {readFacebookVisibility} from "@/integrations/facebook-visibility";

export async function checkFacebookVisibilityAction(input:unknown){
  const parsed=z.object({projectId:z.string().uuid()}).safeParse(input),user=await currentUser();
  if(!databaseConfigured||!user||!parsed.success)return{ok:false as const,error:"Sign in and select a video."};
  const [owned]=await db.select({channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
  if(!owned)return{ok:false as const,error:"Video unavailable."};
  const [post]=await db.select().from(publications).where(and(eq(publications.projectId,parsed.data.projectId),eq(publications.platform,"facebook"))).limit(1);
  if(!post?.externalPostId)return{ok:false as const,error:"No Facebook upload receipt is saved. Check Facebook before another upload."};
  const postId=post.externalPostId;
  try{
    const account=await connectedPlatformToken(owned.channelId,"facebook");if(!account)return{ok:false as const,error:"Reconnect Facebook before checking this saved upload."};
    const observed=await readFacebookVisibility(postId,account.accessToken);
    if(!observed.known)return{ok:false as const,error:"Facebook public status could not be verified. The saved upload was not changed or sent again."};
    const status=observed.published?"published":observed.failed||post.status==="published"?"needs_review":post.scheduledFor?"scheduled":"processing";
    const confirmed=await db.transaction(async tx=>{
      const [owner]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).for("update");if(!owner)return false;
      const [updated]=await tx.update(publications).set({status,publishedAt:observed.published?post.publishedAt??new Date():null,scheduledFor:observed.published?null:post.scheduledFor,error:status==="needs_review"?"Check the original Facebook upload. Do not upload again until its state is clear.":null,updatedAt:new Date()}).where(and(eq(publications.id,post.id),eq(publications.status,post.status),eq(publications.externalPostId,postId))).returning({id:publications.id});
      if(updated&&observed.published)await tx.update(projects).set({stage:"engage",nextAction:"Monitor real comments and performance",updatedAt:new Date()}).where(and(eq(projects.id,parsed.data.projectId),inArray(projects.stage,["edit","publish"])));
      return Boolean(updated);
    });
    if(!confirmed)return{ok:false as const,error:"This upload changed while checking. Refresh its saved receipt; nothing was resent."};
    revalidatePath("/publish");revalidatePath("/engage");revalidatePath("/comments");
    return{ok:true as const,message:observed.published?"Facebook confirmed this video is public and processed.":status==="scheduled"?"Facebook has not confirmed a public release yet. Keep checking the original scheduled upload.":status==="needs_review"?"Facebook needs review. Check the original upload before another attempt.":"Facebook is still processing this upload. No second video was sent."};
  }catch{return{ok:false as const,error:"Facebook status could not be checked. The saved upload was not resent. Review the account connection or original upload."};}
}
