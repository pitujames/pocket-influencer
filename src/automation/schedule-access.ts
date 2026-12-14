import "server-only";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, databaseConfigured } from "@/db/client";
import { channels, jobs } from "@/db/schema";
import { parseScheduleKey, scheduleKey, scheduleGrantKey, scheduleBeatKey } from "@/domain/schedule-key";
import { scheduleHeartbeatFresh } from "@/domain/scheduled-release";

export function schedulesEnabled() { return process.env.CREATOR_SCHEDULES_ENABLED === "true" && process.env.CREATOR_AUTOMATION_PAUSED !== "true"; }

export async function prepareScheduleAccess(userId: string, channelId: string) {
  const secret = process.env.CREATOR_AUTOMATION_SECRET ?? "";
  if (secret.length < 32) throw new Error("Background key is not configured.");
  const nonce = await db.transaction(async tx => {
    const [owner] = await tx.select({ id: channels.id }).from(channels).where(and(eq(channels.id, channelId), eq(channels.userId, userId))).for("update");
    if (!owner) throw new Error("Channel unavailable.");
    const [old] = await tx.select().from(jobs).where(eq(jobs.idempotencyKey, scheduleGrantKey(channelId))).limit(1);
    if (old?.status === "enabled" && old.input.userId === userId && typeof old.input.nonce === "string") return old.input.nonce;
    const nonce = randomUUID(), input = { userId, channelId, nonce, scope: "schedules_v1" };
    await tx.insert(jobs).values({ type: "schedule_access", status: "enabled", idempotencyKey: scheduleGrantKey(channelId), input }).onConflictDoUpdate({ target: jobs.idempotencyKey, set: { status: "enabled", input, updatedAt: new Date() } });
    return nonce;
  });
  return { header: `Bearer ${scheduleKey(channelId, nonce, secret)}`, url: "https://creatorcrew-studio.vercel.app/api/automation/schedules/tick" };
}

export async function authenticateScheduleAccess(header: string | null) {
  const parsed = parseScheduleKey(header, process.env.CREATOR_AUTOMATION_SECRET);
  if (!parsed) return null;
  const [row] = await db.select({ job: jobs, userId: channels.userId }).from(jobs).innerJoin(channels, eq(channels.id, parsed.channelId)).where(and(eq(jobs.idempotencyKey, scheduleGrantKey(parsed.channelId)), eq(jobs.type, "schedule_access"))).limit(1);
  return row?.job.status === "enabled" && row.job.input.scope === "schedules_v1" && row.job.input.nonce === parsed.nonce && row.job.input.channelId === parsed.channelId && row.job.input.userId === row.userId ? { channelId: parsed.channelId, userId: row.userId } : null;
}

export async function scheduleAccessStatus(channelId: string) {
  if (!databaseConfigured) return { ready: false, configured: false, lastCompletedAt: null, message: "Database unavailable." };
  const [grant, beat] = await Promise.all([
    db.select({ grant: jobs, userId: channels.userId }).from(jobs).innerJoin(channels, eq(channels.id, channelId)).where(eq(jobs.idempotencyKey, scheduleGrantKey(channelId))).limit(1),
    db.select().from(jobs).where(eq(jobs.idempotencyKey, scheduleBeatKey(channelId))).limit(1),
  ]);
  const access=grant[0], row=access?.grant;
  const configured = row?.type === "schedule_access" && row.status === "enabled" && row.input.scope === "schedules_v1" && row.input.channelId === channelId && row.input.userId === access?.userId;
  const running = scheduleHeartbeatFresh(beat[0], channelId), credentialConfigured=(process.env.CREATOR_AUTOMATION_SECRET??"").length>=32;
  const ready = schedulesEnabled() && credentialConfigured && configured && running;
  return { ready, configured, lastCompletedAt: beat[0]?.output?.scope === "schedules_v1" && beat[0].output.channelId === channelId && typeof beat[0].output.completedAt === "string" ? beat[0].output.completedAt : null, message: !schedulesEnabled() ? "Scheduled posting is paused or not enabled." : !credentialConfigured ? "Background key is not configured." : !configured ? "Connect the free posting scheduler once." : !running ? "Posting worker has not completed a recent run. Scheduling is unavailable." : "Cloud posting worker verified. Your browser and PC can be closed." };
}
