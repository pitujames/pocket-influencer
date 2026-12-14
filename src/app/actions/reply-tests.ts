"use server";
import {and,eq} from "drizzle-orm";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {schedulerAvailable} from "@/automation/status";
import {replyTestInputSchema} from "@/domain/reply-test";

export async function queueReplyDeliveryTestAction(input:unknown){
 const parsed=replyTestInputSchema.safeParse(input),user=await currentUser();
 if(!databaseConfigured||!user||!parsed.success)return{ok:false,error:"Sign in and confirm the one-time public test."};
 if(!await schedulerAvailable())return{ok:false,error:"The background scheduler must be healthy before a delivery test."};
 const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
 if(!owned)return{ok:false,error:"Project unavailable."};
 const result=await db.transaction(async tx=>{
  await tx.select({id:projects.id}).from(projects).where(eq(projects.id,owned.id)).for("update");
  const [policy]=await tx.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"auto_reply_policy"),eq(jobs.status,"enabled"))).limit(1);
  if(!policy)return{ok:false,error:"Enable this video's background replies first."};
  const [post]=await tx.select({externalId:publications.externalPostId}).from(publications).where(and(eq(publications.projectId,owned.id),eq(publications.platform,parsed.data.platform),eq(publications.status,"published"))).limit(1);
  if(!post?.externalId)return{ok:false,error:"This destination has no confirmed public post."};
  const [queued]=await tx.insert(jobs).values({projectId:owned.id,type:"auto_reply_test",status:"pending",idempotencyKey:`reply-test:${owned.id}:${parsed.data.platform}`,input:{userId:user.id,platform:parsed.data.platform,postId:post.externalId},output:{message:"Queued: one disclosed public comment and reply. Waiting for the scheduler."}}).onConflictDoNothing().returning({id:jobs.id});
  return queued?{ok:true,message:"One-time test queued. CreatorCrew's background worker will run it; do not click again."}:{ok:true,message:"A test already exists for this video and destination. Its status is shown below; no duplicate was queued."};
 });
 revalidatePath("/engage");revalidatePath("/publish");return result;
}
