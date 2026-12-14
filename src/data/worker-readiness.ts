import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { channels, jobs } from "@/db/schema";
import { commentSchedulerStatus } from "@/automation/comment-scheduler";
import { scheduleAccessStatus, schedulesEnabled } from "@/automation/schedule-access";

/** Read stored, channel-owned evidence. Never wakes a worker or calls a provider. */
export async function loadOwnedWorkerReadiness(userId: string) {
  const owned = await db.select({ id: channels.id, name: channels.name }).from(channels).where(eq(channels.userId, userId));
  return Promise.all(owned.map(async channel => {
    const [comments, posting] = await Promise.all([commentSchedulerStatus(channel.id), scheduleAccessStatus(channel.id)]);
    return { channelId: channel.id, channelName: channel.name, comments, posting };
  }));
}
export type OwnedWorkerReadiness = Awaited<ReturnType<typeof loadOwnedWorkerReadiness>>;

/** Operator-only aggregate. Call only AFTER the health endpoint's root authentication. */
export async function loadOperatorWorkerHealth() {
  const grants=await db.select({channelId:channels.id,type:jobs.type}).from(jobs).innerJoin(channels,sql`${jobs.input}->>'channelId' = ${channels.id}::text`).where(and(eq(jobs.status,"enabled"),inArray(jobs.type,["comment_scheduler_access","schedule_access"]),sql`${jobs.input}->>'userId' = ${channels.userId}`));
  const comments=await Promise.all(grants.filter(row=>row.type==="comment_scheduler_access").map(row=>commentSchedulerStatus(row.channelId)));
  const posting=await Promise.all(grants.filter(row=>row.type==="schedule_access"&&schedulesEnabled()).map(row=>scheduleAccessStatus(row.channelId)));
  const group=(rows:Array<{ready:boolean;lastCompletedAt:string|null}>)=>({configured:rows.length,ready:rows.filter(row=>row.ready).length,lastCompletedAt:rows.map(row=>row.lastCompletedAt).filter((at):at is string=>Boolean(at)).sort()[0]??null});
  return {comments:group(comments),posting:group(posting)};
}
