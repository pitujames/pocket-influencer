import "server-only";
import { and, asc, eq, inArray, lt, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { artifacts, channels, jobs, projects, publications } from "@/db/schema";
import { SCHEDULE_JOB, SCHEDULE_SCOPE, scheduleBinding, preparationDue, releaseMissed, nativeSchedule, type ScheduleBinding } from "@/domain/scheduled-release";
import { scheduleBeatKey, scheduleGrantKey } from "@/domain/schedule-key";
import { schedulesEnabled } from "./schedule-access";
import { publishingBundle } from "@/domain/publishing-source";
import { hasReleaseApproval } from "@/integrations/release-context";
import { loadOwnedPublishContext } from "@/integrations/publish-context";
import { scheduleConnection, prepareScheduledProvider, observeScheduledProvider, publishPreparedContainer, type ScheduleReceipt } from "@/integrations/scheduled-provider";
import { sanitizeDeliveryError } from "@/domain/release";
import { retireProjectArchives } from "@/data/drive-archive";

type Job = typeof jobs.$inferSelect;
const active = ["pending", "processing", "ready", "native_scheduled"];
const working = ["preparing", "checking", "publishing"];

async function stillAuthorized(userId: string, channelId: string) {
  if (!schedulesEnabled()) return false;
  const [grant] = await db.select({ job: jobs }).from(jobs).innerJoin(channels, and(eq(channels.id, channelId), eq(channels.userId, userId))).where(and(eq(jobs.type, "schedule_access"), eq(jobs.idempotencyKey, scheduleGrantKey(channelId)), eq(jobs.status, "enabled"))).limit(1);
  return grant?.job.input.userId === userId && grant.job.input.channelId === channelId;
}

async function validateContext(job: Job, binding: ScheduleBinding) {
  if (!job.projectId || !await stillAuthorized(binding.userId, binding.channelId)) throw new Error("Scheduled posting is paused or channel access was disconnected.");
  const context = await loadOwnedPublishContext(binding.userId, job.projectId, binding.platform);
  if (!context || context.channelId !== binding.channelId || context.sourceId !== binding.sourceId || context.videoId !== binding.videoId || context.copyId !== binding.copyId) throw new Error("Approved video or copy changed. Review this schedule before any delivery.");
  const found = await db.select().from(artifacts).where(eq(artifacts.projectId, job.projectId));
  const bundle = publishingBundle(found), release = found.filter(a => a.kind === "release_approval").sort((a, b) => b.revision - a.revision)[0];
  if (!bundle || release?.id !== binding.releaseId || !hasReleaseApproval(bundle, found, binding.platform)) throw new Error("This destination's release approval changed.");
  const [post] = await db.select().from(publications).where(and(eq(publications.id, binding.publicationId), eq(publications.projectId, job.projectId), eq(publications.platform, binding.platform))).limit(1);
  if (!post || post.status === "published" || post.scheduledFor?.toISOString() !== binding.publishAt) throw new Error("The saved release time or delivery state changed. Nothing was resent.");
  const provider = { userId: binding.userId, channelId: binding.channelId, platform: binding.platform, accountId: binding.accountId, pathname: context.video.pathname, content: post.package, publishAt: binding.publishAt };
  const connection = await scheduleConnection(provider);
  if (connection.accountId !== binding.accountId) throw new Error("The connected destination account changed. Review before rescheduling.");
  return provider;
}

function receiptFor(job: Job): ScheduleReceipt | null {
  const r = job.output?.receipt as Partial<ScheduleReceipt> | undefined;
  return typeof r?.id === "string" && (r.kind === "native" || r.kind === "container") ? r as ScheduleReceipt : null;
}

async function record(job: Job, status: string, detail: Record<string, unknown> = {}, error: string | null = null) {
  const at = new Date().toISOString();
  const history = Array.isArray(job.output?.history) ? job.output.history.slice(-29) : [];
  const output = { ...job.output, ...detail, history: [...history, { at, status }], lastCheckedAt: at };
  await db.update(jobs).set({ status, output, error, updatedAt: new Date() }).where(eq(jobs.id, job.id));
  job.status = status; job.output = output; job.error = error;
}

async function held(job: Job, b: ScheduleBinding, status: "failed" | "needs_review" | "missed", error: string) {
  await record(job, status, {}, error);
  await db.update(publications).set({ status: status === "failed" ? "failed" : "needs_review", error, updatedAt: new Date() }).where(and(eq(publications.id, b.publicationId), eq(publications.projectId, job.projectId!), sql`${publications.status} <> 'published'`));
}

async function confirmPublished(job: Job, b: ScheduleBinding, receipt: ScheduleReceipt) {
  // The provider receipt is persisted before stage changes; no upload/send retry is needed.
  await db.update(publications).set({ status: "published", externalPostId: receipt.id, externalUrl: receipt.url ?? null, publishedAt: new Date(), scheduledFor: null, error: null, updatedAt: new Date() }).where(eq(publications.id, b.publicationId));
  await record(job, "published", { receipt, confirmedAt: new Date().toISOString() });
  await db.update(projects).set({ stage: "engage", nextAction: "Monitor comments and results for the confirmed release", updatedAt: new Date() }).where(eq(projects.id, job.projectId!));
  try { if (job.projectId) await retireProjectArchives(job.projectId); } catch { /* Confirmed social delivery remains confirmed; storage status is separately reviewable. */ }
}

/** One durable step per job. No browser, local disk, model, Story, DM or legacy queue. */
export async function advanceScheduledRelease(job: Job, channelId: string, userId: string) {
  const parsed = scheduleBinding.safeParse(job.input);
  if (!parsed.success || parsed.data.channelId !== channelId || parsed.data.userId !== userId || job.type !== SCHEDULE_JOB || !active.includes(job.status)) return;
  const b = parsed.data, receipt = receiptFor(job), now = Date.now();
  if (typeof job.output?.nextCheckAt === "string" && Date.parse(job.output.nextCheckAt) > now) return;
  if (job.status === "pending" && !preparationDue(b, now)) return;
  const [claimed] = await db.update(jobs).set({ status: job.status === "pending" ? "preparing" : "checking", updatedAt: new Date() }).where(and(eq(jobs.id, job.id), eq(jobs.status, job.status))).returning({ id: jobs.id });
  if (!claimed) return;
  let wrote = false;
  try {
    // Analytics/manual visibility checks may confirm this same native upload
    // first. Adopt that exact receipt instead of downgrading it or uploading again.
    if(receipt?.kind==="native"&&await stillAuthorized(userId,channelId)){
      const[confirmed]=await db.select().from(publications).where(and(eq(publications.id,b.publicationId),eq(publications.projectId,job.projectId!),eq(publications.status,"published"),eq(publications.externalPostId,receipt.id))).limit(1);
      if(confirmed){await record(job,"published",{receipt:{...receipt,url:confirmed.externalUrl??receipt.url},confirmedAt:(confirmed.publishedAt??new Date()).toISOString()});return;}
    }
    const provider = await validateContext(job, b);
    const beforeWrite = async () => {
      if (!await stillAuthorized(userId, channelId)) throw new Error("Scheduled posting was paused before delivery.");
      wrote = true;
      await record(job, receipt?.kind === "container" ? "publishing" : "preparing", { remoteRequestAt: new Date().toISOString() });
    };
    if (!receipt) {
      if (releaseMissed(b) || Date.now() >= Date.parse(b.publishAt) - 10 * 60_000) return await held(job, b, "missed", "Preparation did not finish before the safe release window. Choose a new time; no late upload was started.");
      const prepared = await prepareScheduledProvider(provider, beforeWrite);
      // A crash after this checkpoint can only read/reconcile this exact provider object.
      await record(job, prepared.kind === "native" ? "native_scheduled" : "processing", { receipt: prepared, preparedAt: new Date().toISOString() });
      await db.update(publications).set({ status: prepared.kind === "native" ? "scheduled_native_pending" : "scheduled_processing", externalPostId: prepared.kind === "native" ? prepared.id : null, externalUrl: prepared.url ?? null, updatedAt: new Date() }).where(eq(publications.id, b.publicationId));
      return;
    }
    const observed = await observeScheduledProvider(provider, receipt);
    if (observed.published) {
      // A provider going public early is a real delivery requiring attention, never a reason to resend.
      await confirmPublished(job, b, { ...receipt, url: observed.url ?? receipt.url });
      if (Date.now() + 60_000 < Date.parse(b.publishAt)) await db.update(jobs).set({ error: "Provider reported an early public release. Inspect the platform; do not upload again." }).where(eq(jobs.id, job.id));
      return;
    }
    if (observed.failed) return await held(job, b, "needs_review", "The platform rejected, expired or changed the prepared video. Inspect its receipt before rescheduling.");
    if (receipt.kind === "native") {
      if (!observed.scheduled) return await held(job, b, "needs_review", "The platform's exact private schedule could not be confirmed. Check the saved upload; nothing was resent.");
      if (releaseMissed(b)) return await held(job, b, "needs_review", "The platform has not confirmed a public release after the scheduled time. Check the original upload; nothing was resent.");
      const nextCheckAt = observed.ready ? new Date(Date.now() < Date.parse(b.readyBy) ? Date.parse(b.readyBy) : Date.now() < Date.parse(b.publishAt) ? Date.parse(b.publishAt) : Date.now() + 60_000).toISOString() : new Date(Date.now() + 60_000).toISOString();
      const readinessLate=job.output?.readyDeadlineMissed===true||(!job.output?.readyAt&&Date.now()>Date.parse(b.readyBy));
      await record(job, "native_scheduled", { nativeConfirmedAt: new Date().toISOString(), nextCheckAt, ...(observed.ready ? { readyAt: job.output?.readyAt ?? new Date().toISOString() } : {}), readyDeadlineMissed: readinessLate });
      await db.update(publications).set({status:"scheduled",updatedAt:new Date()}).where(eq(publications.id,b.publicationId));
      return;
    }
    if (releaseMissed(b)) return await held(job, b, "missed", "The cloud release window was missed. No late post was sent; choose a new time.");
    if (!observed.ready) { await record(job, "processing", { readyDeadlineMissed: Date.now() >= Date.parse(b.readyBy) }); return; }
    if (Date.now() < Date.parse(b.publishAt)) {
      await record(job, "ready", { readyAt: job.output?.readyAt ?? new Date().toISOString(), readyDeadlineMissed:job.output?.readyDeadlineMissed===true||(!job.output?.readyAt&&Date.now()>Date.parse(b.readyBy)), nextCheckAt: new Date(Date.now() < Date.parse(b.readyBy) ? Date.parse(b.readyBy) : Date.parse(b.publishAt)).toISOString() });
      await db.update(publications).set({ status: "scheduled_ready", updatedAt: new Date() }).where(eq(publications.id, b.publicationId));
      return;
    }
    // Check binding and access again immediately before the public send.
    await validateContext(job, b);
    const posted = await publishPreparedContainer(provider, receipt, beforeWrite);
    await record(job, "checking", { receipt: { ...receipt, postId: posted.id }, providerPostId: posted.id, providerUrl: posted.url ?? null });
    await confirmPublished(job, b, { id: posted.id, kind: "container", url: posted.url });
  } catch (error) {
    await held(job, b, wrote || receipt ? "needs_review" : "failed", wrote || receipt ? "Provider confirmation needs review. Check the existing upload or post before another attempt; no automatic resend." : sanitizeDeliveryError(error));
  }
}

export async function runChannelSchedules(channelId: string, userId: string) {
  if (!await stillAuthorized(userId, channelId)) return false;
  const leaseInput = { channelId, token: randomUUID() }, leaseKey = `schedule-lease:${channelId}`;
  const [lease] = await db.insert(jobs).values({ type: "schedule_lease", status: "running", idempotencyKey: leaseKey, input: leaseInput }).onConflictDoUpdate({ target: jobs.idempotencyKey, set: { status: "running", input: leaseInput, updatedAt: new Date() }, setWhere: lt(jobs.updatedAt, new Date(Date.now() - 6 * 60_000)) }).returning({ id: jobs.id });
  if (!lease) return false;
  let success = false;
  try {
    // Interrupted remote writes are never returned to the pending queue.
    const stale = await db.select().from(jobs).where(and(eq(jobs.type, SCHEDULE_JOB), sql`${jobs.input}->>'channelId'=${channelId}`, sql`${jobs.input}->>'userId'=${userId}`, inArray(jobs.status, working), lt(jobs.updatedAt, new Date(Date.now() - 7 * 60_000))));
    for (const job of stale) { const b = scheduleBinding.safeParse(job.input); if (b.success) await held(job, b.data, "needs_review", "Worker stopped before confirmation. Inspect the saved provider receipt; no automatic resend."); }
    const rows = await db.select().from(jobs).where(and(eq(jobs.type, SCHEDULE_JOB), sql`${jobs.input}->>'channelId'=${channelId}`, sql`${jobs.input}->>'userId'=${userId}`, inArray(jobs.status, active))).orderBy(asc(jobs.updatedAt)).limit(60);
    // Due releases go first; a large future YouTube upload cannot starve them.
    rows.sort((a, b) => Number(Date.parse(String(b.input.publishAt)) <= Date.now()) - Number(Date.parse(String(a.input.publishAt)) <= Date.now()));
    const deadline = Date.now() + 230_000;
    let handled = 0;
    for (const job of rows) {
      if (Date.now() > deadline - 75_000 || handled >= 4) break;
      if (typeof job.output?.nextCheckAt === "string" && Date.parse(job.output.nextCheckAt) > Date.now()) continue;
      // A future large native upload must not occupy the channel lease while a
      // prepared cloud release is about to become due.
      if(job.status==="pending"&&["youtube","facebook"].includes(String(job.input.platform))&&rows.some(other=>other.id!==job.id&&["ready","processing"].includes(other.status)&&Date.parse(String(other.input.publishAt))<=Date.now()+5*60_000))continue;
      if (job.status === "pending") { const b = scheduleBinding.safeParse(job.input); if (!b.success || !preparationDue(b.data)) continue; }
      await advanceScheduledRelease(job, channelId, userId); handled++;
    }
    success = true;
  } finally {
    await db.transaction(async tx => {
      const [released] = await tx.update(jobs).set({ status: "idle", updatedAt: new Date(0) }).where(and(eq(jobs.id, lease.id), eq(jobs.input, leaseInput))).returning({ id: jobs.id });
      if (released) await tx.insert(jobs).values({ type: "schedule_heartbeat", status: success ? "connected" : "error", idempotencyKey: scheduleBeatKey(channelId), input: { channelId }, output: { scope: SCHEDULE_SCOPE, channelId, completedAt: new Date().toISOString(), succeeded: success } }).onConflictDoUpdate({ target: jobs.idempotencyKey, set: { status: success ? "connected" : "error", output: { scope: SCHEDULE_SCOPE, channelId, completedAt: new Date().toISOString(), succeeded: success }, updatedAt: new Date() } });
    });
  }
  return success;
}
