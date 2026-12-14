"use server";
import {and,eq,lt,or,sql,inArray} from "drizzle-orm";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {db,databaseConfigured} from "@/db/client";
import {channels,projects,publications,jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";

const inputSchema=z.object({projectId:z.string().uuid(),platform:z.enum(["youtube","instagram","facebook","threads","pinterest"]),confirmedNoPost:z.literal(true)});
export async function allowPublishRetryAction(input:unknown){
  const parsed=inputSchema.safeParse(input);
  if(!databaseConfigured||!parsed.success)return{ok:false as const,error:"Check the recovery request."};
  const user=await currentUser();if(!user)return{ok:false as const,error:"Sign in first."};
  const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
  if(!owned)return{ok:false as const,error:"Project not found."};
  // An active five-minute upload cannot be unlocked while it is still running.
  const [reset]=await db.update(publications).set({status:"failed",error:"Creator checked the destination and confirmed no post exists. Retry is available.",updatedAt:new Date()})
    .where(and(eq(publications.projectId,owned.id),eq(publications.platform,parsed.data.platform),or(eq(publications.status,"needs_review"),and(eq(publications.status,"uploading"),lt(publications.updatedAt,new Date(Date.now()-15*60_000)))))).returning({id:publications.id});
  if(!reset)return{ok:false as const,error:"The upload may still be running. Wait, then check the destination before retrying."};
  // Only the creator's explicit no-post/no-schedule check closes an uncertain
  // new scheduler record. Receipt history stays intact; no worker retry follows.
  await db.update(jobs).set({status:"cancelled",error:"Creator verified no remote post or schedule exists; a new reviewed request is required.",updatedAt:new Date()}).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"scheduled_release_v1"),sql`${jobs.input}->>'platform'=${parsed.data.platform}`,inArray(jobs.status,["needs_review","missed"])));
  revalidatePath("/publish");return{ok:true as const};
}
