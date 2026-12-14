"use server";
import { z } from "zod";
import { and, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, jobs, projects, publications } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { scheduleInput, scheduleTimes, SCHEDULE_JOB, SCHEDULE_SCOPE, scheduleBinding } from "@/domain/scheduled-release";
import { scheduleGrantKey } from "@/domain/schedule-key";
import { prepareScheduleAccess, scheduleAccessStatus } from "@/automation/schedule-access";
import { loadOwnedPublishContext } from "@/integrations/publish-context";
import { scheduleConnection } from "@/integrations/scheduled-provider";
import { publishingBundle } from "@/domain/publishing-source";
import { hasReleaseApproval } from "@/integrations/release-context";

async function ownerChannel(input: unknown) {
  const id = z.string().uuid().safeParse(input), user = await currentUser();
  if (!databaseConfigured || !id.success || !user) return null;
  const [channel] = await db.select().from(channels).where(and(eq(channels.id, id.data), eq(channels.userId, user.id))).limit(1);
  return channel ? { user, channel } : null;
}

export async function preparePostingSchedulerAction(input: unknown) {
  const parsed = z.object({ channelId: z.string().uuid(), approved: z.literal(true) }).safeParse(input);
  const owner = parsed.success ? await ownerChannel(parsed.data.channelId) : null;
  if (!owner) return { ok: false as const, error: "Review this channel's scheduler permission first." };
  try { return { ok: true as const, ...await prepareScheduleAccess(owner.user.id, owner.channel.id) }; }
  catch { return { ok: false as const, error: "Scheduler header could not be prepared. No social permission changed." }; }
}
export async function checkPostingSchedulerAction(input: unknown) {
  const owner = await ownerChannel(input);
  return owner ? { ok: true as const, ...await scheduleAccessStatus(owner.channel.id) } : { ok: false as const, error: "Channel unavailable." };
}
export async function disconnectPostingSchedulerAction(input: unknown) {
  const owner = await ownerChannel(input); if (!owner) return { ok: false as const, error: "Channel unavailable." };
  await db.update(jobs).set({ status: "disabled", updatedAt: new Date() }).where(eq(jobs.idempotencyKey, scheduleGrantKey(owner.channel.id)));
  revalidatePath("/settings/scheduler");
  return { ok: true as const, message: "Cloud dispatch disconnected. Native YouTube/Facebook schedules already accepted by the provider must be cancelled there." };
}

export async function saveCloudScheduleAction(input: unknown) {
  const parsed = scheduleInput.safeParse(input), user = await currentUser();
  if (!databaseConfigured || !user || !parsed.success) return { ok: false as const, error: "Sign in and choose a valid destination and zoned release time." };
  let times: ReturnType<typeof scheduleTimes>;
  try { times = scheduleTimes(parsed.data.publishAt); } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Choose a future release time." }; }
  const context = await loadOwnedPublishContext(user.id, parsed.data.projectId, parsed.data.platform);
  if (!context) return { ok: false as const, error: "Upload the final video and save its reviewed copy first." };
  if (!(await scheduleAccessStatus(context.channelId)).ready) return { ok: false as const, error: "Connect the free cloud posting scheduler and verify a completed run first. Comment-worker health does not enable scheduled posting." };
  let accountId: string;
  try { accountId = (await scheduleConnection({ userId: user.id, channelId: context.channelId, platform: parsed.data.platform })).accountId; }
  catch { return { ok: false as const, error: `Reconnect ${parsed.data.platform} with publishing permission before scheduling. No video was sent.` }; }
  const result = await db.transaction(async tx => {
    await tx.select({ id: projects.id }).from(projects).where(eq(projects.id, context.project.id)).for("update");
    const found = await tx.select().from(artifacts).where(eq(artifacts.projectId, context.project.id));
    const bundle = publishingBundle(found), release = found.filter(a => a.kind === "release_approval").sort((a, b) => b.revision - a.revision)[0];
    if (!bundle?.reviewed || bundle.source.id !== context.sourceId || bundle.copyId !== context.copyId || bundle.videos.find(v => v.platform === parsed.data.platform)?.video?.id !== context.videoId || !release || !hasReleaseApproval(bundle, found, parsed.data.platform)) return { ok: false as const, error: "The video, copy or selected release destinations changed. Review before scheduling." };
    const [post] = await tx.insert(publications).values({ projectId: context.project.id, platform: parsed.data.platform, status: "scheduled_pending", package: context.contentPackage, scheduledFor: new Date(times.publishAt) }).onConflictDoUpdate({ target: [publications.projectId, publications.platform], set: { status: "scheduled_pending", package: context.contentPackage, scheduledFor: new Date(times.publishAt), externalPostId: null, externalUrl: null, error: null, updatedAt: new Date() }, setWhere: inArray(publications.status, ["draft", "failed"]) }).returning({ id: publications.id });
    if (!post) return { ok: false as const, error: "This destination is already queued, uploaded or published. Check its existing receipt." };
    const binding = scheduleBinding.parse({ scope: SCHEDULE_SCOPE, userId: user.id, channelId: context.channelId, publicationId: post.id, sourceId: context.sourceId, videoId: context.videoId, copyId: context.copyId, releaseId: release.id, platform: parsed.data.platform, accountId, ...times });
    const output={ savedAt: new Date().toISOString(), history: [{ status: "pending", at: new Date().toISOString() }] };
    const [queued]=await tx.insert(jobs).values({ projectId: context.project.id, type: SCHEDULE_JOB, status: "pending", idempotencyKey: `schedule-v1:${post.id}:${times.publishAt}`, input: binding, output }).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"pending",input:binding,output,error:null,updatedAt:new Date()},setWhere:inArray(jobs.status,["failed","cancelled"])}).returning({id:jobs.id});
    if(!queued)throw new Error("This exact schedule already has a delivery record. Review it before another attempt.");
    await tx.update(projects).set({ stage: "publish", nextAction: "Cloud preparation queued; check readiness 15 minutes before release", updatedAt: new Date() }).where(eq(projects.id, context.project.id));
    return { ok: true as const, scheduledFor: times.publishAt, readyBy: times.readyBy };
  });
  revalidatePath("/publish"); return result;
}

export async function cancelCloudScheduleAction(input: unknown) {
  const parsed = z.object({ projectId: z.string().uuid(), platform: scheduleInput.shape.platform }).safeParse(input), user = await currentUser();
  if (!databaseConfigured || !user || !parsed.success) return { ok: false as const, error: "Sign in and select a schedule." };
  const result = await db.transaction(async tx => {
    const [owner] = await tx.select({ id: projects.id }).from(projects).innerJoin(channels, and(eq(channels.id, projects.channelId), eq(channels.userId, user.id))).where(eq(projects.id, parsed.data.projectId)).for("update");
    if (!owner) return { ok: false as const, error: "Project unavailable." };
    const rows = await tx.select().from(jobs).where(and(eq(jobs.projectId, owner.id), eq(jobs.type, SCHEDULE_JOB))).orderBy(desc(jobs.createdAt));
    const job = rows.find(j => j.input.platform === parsed.data.platform && j.status !== "cancelled");
    if (!job || !["pending", "processing", "ready"].includes(job.status) || (job.output?.receipt as { kind?: string } | undefined)?.kind === "native") return { ok: false as const, error: "Preparation/delivery already started, or the platform holds this schedule. Check and cancel the original upload on the platform; nothing was resent." };
    const [cancelled] = await tx.update(jobs).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(jobs.id, job.id), eq(jobs.status, job.status))).returning({ id: jobs.id });
    if (!cancelled) return { ok: false as const, error: "Worker already claimed this schedule. Refresh its receipt before changing it." };
    await tx.update(publications).set({ status: "draft", scheduledFor: null, externalPostId: null, externalUrl: null, error: null, updatedAt: new Date() }).where(and(eq(publications.id, String(job.input.publicationId)), inArray(publications.status, ["scheduled_pending", "scheduled_processing", "scheduled_ready"])));
    return { ok: true as const };
  }); revalidatePath("/publish"); return result;
}
