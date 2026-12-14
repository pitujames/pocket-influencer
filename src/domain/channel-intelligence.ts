import { z } from "zod";
import type {PlanTiming} from "./contracts";

export const analyticsPlatforms = ["youtube", "instagram", "facebook", "threads"] as const;
export type AnalyticsPlatform = typeof analyticsPlatforms[number];
export const channelTimezone=(dna:{regions:string[];baseLocation?:string})=>/india|thane|mumbai|maharashtra/i.test([...dna.regions,dna.baseLocation??""].join(" "))?"Asia/Kolkata":"UTC";
export const researchVideoSchema = z.object({
  id: z.string().regex(/^[\w-]{11}$/), title: z.string().min(1).max(300),
  creatorId: z.string().regex(/^UC[\w-]{22}$/), creator: z.string().max(160),
  publishedAt: z.string().datetime(), capturedAt: z.string().datetime(),
  views: z.number().int().nonnegative().nullable(), followers: z.number().int().nonnegative().nullable(),
  durationSeconds: z.number().positive().nullable(), query: z.string().max(180),
});
export type ResearchVideo = z.infer<typeof researchVideoSchema>;
export const dnaResearchSchema = z.object({
  formatIntent:z.enum(["people_food_challenge","general"]).optional(),
  channelId: z.string().uuid(), dnaUpdatedAt: z.string().datetime(), capturedAt: z.string().datetime(),
  queries: z.array(z.string().max(180)).max(2), videos: z.array(researchVideoSchema).max(12),
  comparisons: z.array(researchVideoSchema).max(36), warnings: z.array(z.string().max(300)).max(8),
});
export type DNAResearch = z.infer<typeof dnaResearchSchema>;
export function parseDuration(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(value);
  if (!match) return null;
  const seconds = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
  return seconds > 0 ? seconds : null;
}
export function publicCount(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : null;
}
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b), middle = Math.floor(sorted.length / 2);
  return sorted.length ? sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2 : null;
};
/** Public snapshots establish a directional comparison, never a cause of reach. */
export function publicOutlier(video: ResearchVideo, comparisons: ResearchVideo[]) {
  const age = Date.parse(video.capturedAt) - Date.parse(video.publishedAt);
  const unique = new Map(comparisons.map(item => [item.id, item]));
  const usable = [...unique.values()].filter(item => {
    const otherAge = Date.parse(item.capturedAt) - Date.parse(item.publishedAt);
    return item.id !== video.id && item.creatorId === video.creatorId && item.views !== null &&
      video.durationSeconds !== null && item.durationSeconds !== null &&
      item.durationSeconds >= video.durationSeconds * .75 && item.durationSeconds <= video.durationSeconds * 1.25 &&
      age >= 86_400_000 && otherAge >= age * .5 && otherAge <= age * 1.5;
  });
  const baseline = usable.length >= 3 ? median(usable.map(item => item.views!)) : null;
  const multiple = baseline !== null && baseline > 0 && video.views !== null ? video.views / baseline : null;
  return { count: usable.length, baseline, multiple, supported: multiple !== null && multiple >= 3,
    notice: "Public views only; similar duration and observation age, not verified same creative format. This comparison cannot explain reach." };
}

export type TimingSample = { publicationId: string; externalPostId: string | null; platform: string;
  publishedAt: string | null; capturedAt: string; metrics: Record<string, number | undefined>; sourceStatus: string };
/** No hard-coded peak clock time. Repeated snapshots and mirrored project records count once. */
export function postingTimeEvidence(samples: TimingSample[], platform: AnalyticsPlatform, timezone: string, now = Date.now()) {
  const eligible = samples.filter(item => item.platform === platform && item.publishedAt &&
    item.sourceStatus.startsWith(`verified:${platform}`) && Date.parse(item.capturedAt) <= now &&
    now - Date.parse(item.publishedAt!) <= 90 * 86_400_000 &&
    Math.abs((Date.parse(item.capturedAt) - Date.parse(item.publishedAt!)) / 3_600_000 - 24) <= 2 &&
    typeof item.metrics.views === "number" && item.metrics.views >= 0 &&
    typeof item.metrics.durationSeconds === "number" && item.metrics.durationSeconds > 0 &&
    (item.metrics.verticalVideo === 0 || item.metrics.verticalVideo === 1));
  const unique = new Map<string, TimingSample>();
  for (const sample of eligible.sort((a,b) => Math.abs(Date.parse(a.capturedAt)-Date.parse(a.publishedAt!)-86_400_000)-Math.abs(Date.parse(b.capturedAt)-Date.parse(b.publishedAt!)-86_400_000))) {
    const id = sample.externalPostId ?? sample.publicationId;
    if (!unique.has(id)) unique.set(id, sample);
  }
  const groups = new Map<string, TimingSample[]>();
  for (const sample of unique.values()) {
    const duration = sample.metrics.durationSeconds!, band = duration <= 30 ? "up to 30s" : duration <= 60 ? "31–60s" : duration <= 180 ? "61–180s" : "over 180s";
    if (duration > 180) continue; // Do not pool very different long-form running times.
    const key = `${sample.metrics.verticalVideo === 1 ? "vertical" : "horizontal"} · ${band}`;
    groups.set(key, [...(groups.get(key) ?? []), sample]);
  }
  const cohort = [...groups.entries()].sort((a,b) => b[1].length-a[1].length)[0];
  const platformLacksOrientationDuration = ["instagram", "facebook", "threads"].includes(platform);
  const empty = { status: "insufficient" as const, timezone, comparablePosts: cohort?.[1].length ?? 0, slots: [] as Array<{hour:number;posts:number;medianViews:number}>,
    reason: platformLacksOrientationDuration
      ? `${platform === "instagram" ? "Instagram" : platform === "facebook" ? "Facebook" : "Threads"} connector does not import video duration or orientation metadata, so comparable length/aspect cohorts cannot be formed. Native audience-active hours are not imported; audience-active hours are not inferred from views.`
      : "Need 12 distinct recent videos of comparable duration/orientation, with snapshots at 24h ±2h and at least 3 videos in each of two time windows. Native audience-active hours are not imported; audience-active hours are not inferred from views." };
  if (!cohort || cohort[1].length < 12) return empty;
  let formatter: Intl.DateTimeFormat;
  try { formatter = new Intl.DateTimeFormat("en-GB", {timeZone:timezone,hour:"2-digit",hourCycle:"h23"}); } catch { return {...empty,reason:"Confirm a valid channel timezone before comparing posting windows."}; }
  const windows = new Map<number, number[]>();
  for (const sample of cohort[1]) {
    const hour = Math.floor(Number(formatter.format(new Date(sample.publishedAt!))) / 2) * 2;
    windows.set(hour, [...(windows.get(hour) ?? []), sample.metrics.views!]);
  }
  const slots = [...windows].filter(([,values]) => values.length >= 3).map(([hour,values]) => ({hour,posts:values.length,medianViews:median(values)!})).sort((a,b) => b.medianViews-a.medianViews);
  if (slots.length < 2) return empty;
  return { status:"experiment" as const, timezone, comparablePosts:cohort[1].length, slots:slots.slice(0,2),
    reason:`Historical comparison: ${cohort[0]}, 24h ±2h snapshots. Test these windows; topic, weekday and other differences remain confounders. This is not an audience-online heatmap, proven best time or automatic schedule.` };
}

export function inspectTimingGrounding(timing:PlanTiming|undefined,evidence:Array<{platform:string;timing:{status:string;slots:Array<{hour:number}>}}>) {
  if(timing?.basis!=="channel_history")return [];
  const supported=evidence.filter(item=>item.timing.status==="experiment");
  if(!supported.length)return ["No comparable channel-history posting window is available. Use a clearly labelled audience_estimate experiment; do not claim a proven best time or heatmap."];
  const named=supported.filter(item=>new RegExp(item.platform,"i").test(timing.basisLabel));
  if(!named.length)return ["Timing basisLabel must name the platform with the actual comparable-history evidence; do not imply every platform has audience data."];
  for(const item of named){
    const text=timing.platformSlots.find(slot=>slot.platform===item.platform)?.time??"";
    const match=/^(\d{1,2})(?::\d{2})?\s*(am|pm)?$/i.exec(text.trim());
    let hour=match?Number(match[1]):NaN;
    if(match?.[2]){if(hour<1||hour>12)hour=NaN;else hour=hour%12+(/pm/i.test(match[2])?12:0);}
    if(!Number.isInteger(hour)||hour<0||hour>23||!item.timing.slots.some(slot=>hour>=slot.hour&&hour<slot.hour+2))return [`The ${item.platform} history-based clock time is outside its calculated comparison windows. Use the supplied window or label this an audience_estimate experiment.`];
  }
  return [];
}
