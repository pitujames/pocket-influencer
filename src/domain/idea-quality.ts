import {z} from "zod";

// Only the server's completed commissioning review stamps this version.
export const IDEA_REVIEW_VERSION=3 as const;
export const storyEngineSchema=z.object({
  firstFrame:z.string().trim().min(15).max(180),
  viewerQuestion:z.string().trim().min(15).max(180),
  decision:z.string().trim().min(20).max(220),
  reveal:z.string().trim().min(20).max(220),
  sendTo:z.string().trim().min(15).max(180),
  saveFor:z.string().trim().min(15).max(180),
});
export const shootBriefSchema=z.object({
  humanTension:z.string().trim().min(20).max(220),
  viewerTakeaway:z.string().trim().min(20).max(260),
  shootChecks:z.array(z.string().trim().min(8).max(180)).min(3).max(5),
  storyEngine:storyEngineSchema.optional(),
});
// Legacy cards stay readable; only freshly commissioned output needs this shape.
export const commissionedShootBriefSchema=shootBriefSchema.extend({storyEngine:storyEngineSchema});
export type ShootBrief=z.infer<typeof shootBriefSchema>;

export function needsIdeaReview(candidate:{ideaReviewVersion?:number;shootBrief?:unknown},foodChallenge:boolean){
  return foodChallenge&&(candidate.ideaReviewVersion!==IDEA_REVIEW_VERSION||!commissionedShootBriefSchema.safeParse(candidate.shootBrief).success);
}
