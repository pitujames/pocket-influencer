import "server-only";
import { and,eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { jobs,projects,channels } from "@/db/schema";
import {completedHeartbeat} from "@/domain/automation-health";
import {commentSchedulerStatus} from "@/automation/comment-scheduler";
export async function schedulerAvailable(){
  if(process.env.CREATOR_AUTOMATION_MODE==="comments_only")return false;
  if(!databaseConfigured||process.env.CREATOR_AUTOMATION_PAUSED==="true"||!process.env.CREATOR_AUTOMATION_SECRET||process.env.CREATOR_AUTOMATION_SECRET.length<32)return false;
  const [beat]=await db.select({updatedAt:jobs.updatedAt,status:jobs.status,output:jobs.output}).from(jobs).where(eq(jobs.idempotencyKey,"creator-automation-heartbeat")).limit(1);
  return completedHeartbeat(beat);
}

/** Comments-only health does not unlock publication scheduling. */
export async function replySchedulerAvailable(projectId?:string){
 if(process.env.CREATOR_AUTOMATION_MODE!=="comments_only")return schedulerAvailable();
 if(!databaseConfigured||process.env.CREATOR_AUTOMATION_PAUSED==="true"||(process.env.CREATOR_AUTOMATION_SECRET??"").length<32)return false;
 const{currentUser}=await import("@/lib/current-user");const user=await currentUser();if(!user)return false;
 if(projectId){const[owned]=await db.select({channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,projectId)).limit(1);return owned?(await commentSchedulerStatus(owned.channelId)).ready:false;}
 const owned=await db.select({id:channels.id}).from(channels).where(eq(channels.userId,user.id));
 return (await Promise.all(owned.map(channel=>commentSchedulerStatus(channel.id)))).some(status=>status.ready);
}
