import { z } from "zod";

export const SCHEDULE_JOB = "scheduled_release_v1";
export const SCHEDULE_SCOPE = "schedules_v1";
export const PREPARE_LEAD_MS = 30 * 60_000;
export const READY_LEAD_MS = 15 * 60_000;
export const LATE_LIMIT_MS = 2 * 60_000;
export const schedulePlatform = z.enum(["youtube", "facebook", "instagram", "threads"]);
export type SchedulePlatform = z.infer<typeof schedulePlatform>;
export const scheduleInput = z.object({
  projectId: z.string().uuid(), platform: schedulePlatform,
  publishAt: z.string().datetime({ offset: true }),
});
export const scheduleBinding = z.object({
  scope: z.literal(SCHEDULE_SCOPE), userId: z.string().min(1), channelId: z.string().uuid(),
  publicationId: z.string().uuid(), sourceId: z.string().uuid(), videoId: z.string().uuid(),
  copyId: z.string().uuid().nullable(), releaseId: z.string().uuid(),
  platform: schedulePlatform, accountId: z.string().min(1), publishAt: z.string().datetime({ offset: true }),
  prepareAt: z.string().datetime(), readyBy: z.string().datetime(),
});
export type ScheduleBinding = z.infer<typeof scheduleBinding>;

/** UTC instants only; the UI must display the creator's IANA time zone. */
export function scheduleTimes(publishAt: string, now = Date.now()) {
  const date = z.string().datetime({ offset: true }).parse(publishAt);
  const at = Date.parse(date);
  if (at < now + PREPARE_LEAD_MS) throw new Error("Choose a time at least 30 minutes ahead, so preparation can finish 15 minutes before release.");
  if (at > now + 28 * 24 * 60 * 60_000) throw new Error("Choose a release within the next 28 days.");
  return { publishAt: new Date(at).toISOString(), prepareAt: new Date(at - PREPARE_LEAD_MS).toISOString(), readyBy: new Date(at - READY_LEAD_MS).toISOString() };
}

export function nativeSchedule(platform: SchedulePlatform) { return platform === "youtube" || platform === "facebook"; }
export function preparationDue(input: ScheduleBinding, now = Date.now()) {
  // Native schedules are handed to the provider as soon as possible, not at T-15.
  return nativeSchedule(input.platform) || Date.parse(input.prepareAt) <= now;
}
export function releaseMissed(input: ScheduleBinding, now = Date.now()) { return now > Date.parse(input.publishAt) + LATE_LIMIT_MS; }
export function scheduleHeartbeatFresh(beat: { status: string; output?: Record<string, unknown> | null } | undefined, channelId: string, now = Date.now()) {
  const at = typeof beat?.output?.completedAt === "string" ? Date.parse(beat.output.completedAt) : NaN;
  return beat?.status === "connected" && beat.output?.scope === SCHEDULE_SCOPE && beat.output.channelId === channelId && Number.isFinite(at) && at <= now + 10_000 && now - at < 3 * 60_000;
}
export function scheduleStage(status: string) {
  return ({ pending: "Saved · waiting for cloud preparation", preparing: "Uploading to the platform", processing: "Platform is processing the video", ready: "Ready · waiting for release time", native_scheduled: "Upload accepted · verifying platform schedule and readiness", published: "Published · provider confirmed", needs_review: "Needs review · no automatic resend", failed: "Preparation failed · action needed", missed: "Release time missed · choose a new time", cancelled: "Cancelled" } as Record<string, string>)[status] ?? status;
}
