import { describe, expect, it } from "vitest";
import { buildLearningReview, learningReviewSchema } from "@/domain/learning";

describe("evidence-gated learning", () => {
  it("uses only the newest snapshot per platform and keeps observations factual", () => {
    const review = buildLearningReview([
      { platform: "youtube", capturedAt: new Date("2026-09-15T10:00:00Z"), metrics: { views: 120, likes: 9, comments: 3 } },
      { platform: "youtube", capturedAt: new Date("2026-09-14T10:00:00Z"), metrics: { views: 80, likes: 4 } },
      { platform: "instagram", capturedAt: new Date("2026-09-15T10:00:00Z"), metrics: { likes: 15, comments: 2 } },
    ]);
    expect(learningReviewSchema.safeParse(review).success).toBe(true);
    expect(review.evidence).toHaveLength(2);
    expect(review.evidence.find(item => item.platform === "youtube")?.metrics.views).toBe(120);
    expect(review.observed.join(" ")).toContain("120 views");
    expect(review.nextExperiment.measure).toContain("same elapsed time");
  });
});
