import { z } from "zod";

export const learningReviewSchema = z.object({
  adviceVersion:z.number().int().optional(),
  adviceSource:z.enum(["snapshot_only","ai_hypothesis"]).optional(),
  summary: z.string().min(20).max(500),
  observed: z.array(z.string().min(5).max(300)).min(1).max(6),
  keep: z.array(z.string().min(5).max(300)).max(5),
  improve: z.array(z.string().min(5).max(300)).max(5),
  nextExperiment: z.object({
    hypothesis: z.string().min(10).max(400),
    change: z.string().min(5).max(300),
    measure: z.string().min(5).max(300),
  }),
  evidence: z.array(z.object({ platform: z.string(), capturedAt: z.string(), publishedAt:z.string().nullable().optional(),metrics: z.record(z.string(), z.number()) })).min(1),
});

export type LearningReview = z.infer<typeof learningReviewSchema>;

type SnapshotInput = { platform: string; capturedAt: Date; publishedAt?:Date|null; metrics: Record<string, number | undefined> };

export function buildLearningReview(snapshots: SnapshotInput[]): LearningReview {
  const latest = new Map<string, SnapshotInput>();
  for (const snapshot of snapshots) if (!latest.has(snapshot.platform) || latest.get(snapshot.platform)!.capturedAt < snapshot.capturedAt) latest.set(snapshot.platform, snapshot);
  const evidence = [...latest.values()].map(item => ({
    platform: item.platform,
    capturedAt: item.capturedAt.toISOString(),
    publishedAt:item.publishedAt?.toISOString()??null,
    metrics: Object.fromEntries(Object.entries(item.metrics).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] >= 0)),
  }));
  const observed = evidence.map(item => {
    const facts = Object.entries(item.metrics).map(([key, value]) => `${value.toLocaleString("en-IN")} ${key}`).join(", ");
    return `${item.platform}: ${facts || "the platform returned no countable metrics"} at this snapshot.`;
  });
  return learningReviewSchema.parse({
    adviceVersion:2,adviceSource:"snapshot_only",
    summary: `CreatorCrew verified ${evidence.length} platform snapshot${evidence.length === 1 ? "" : "s"}. These are observations, not a claim about why the video performed this way.`,
    observed,
    keep: ["Keep the core concept unchanged for the next comparison so the test isolates one creative change."],
    improve: ["Collect another snapshot after a consistent interval before treating any result as a repeatable pattern."],
    nextExperiment: {
      hypothesis: "A clearer first-two-second promise may improve attention without changing the video's core idea.",
      change: "Test one alternate opening hook; keep the story, length and publishing window as consistent as practical.",
      measure: "Compare average watch duration or retention on the same platform, comparable format and same elapsed time where reported; otherwise collect native analytics before testing attention. Review saves and shares separately, not as proof of watch time.",
    },
    evidence,
  });
}

/** Legacy coaching was not checked for unobserved audiovisual claims. Keep its
 * API evidence, but don't circulate those claims into the UI or crew memory. */
export function readSafeLearningReview(value:unknown){
 const parsed=learningReviewSchema.safeParse(value);if(!parsed.success)return null;
 if(parsed.data.evidence.some(item=>!Number.isFinite(Date.parse(item.capturedAt))||(item.publishedAt&&!Number.isFinite(Date.parse(item.publishedAt)))))return null;
 if(parsed.data.adviceVersion===2)return parsed.data;
 return buildLearningReview(parsed.data.evidence.map(item=>({platform:item.platform,capturedAt:new Date(item.capturedAt),publishedAt:item.publishedAt?new Date(item.publishedAt):null,metrics:item.metrics})));
}
