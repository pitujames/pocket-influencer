import type { SourceEvidence } from "./contracts";
import {radarCandidateSchema,type RadarArtifact} from "./radar";

type Candidate = RadarArtifact["candidates"][number];
export function buildIdeaHandoff(candidate: Candidate, sources: SourceEvidence[]) {
  const evidence = sources.filter(item => candidate.sourceIds.includes(item.id));
  return {candidate, evidence, handoff: {
    objective:candidate.idea, audienceNeed:candidate.audienceNeed, opportunityGap:candidate.opportunityGap,
    angle:candidate.angle, openingHook:candidate.hook, whyNow:candidate.whyNow, dnaFit:candidate.dnaFit,
    format:candidate.format, participant:candidate.participant, location:candidate.location,
    game:candidate.game, gameSummary:candidate.gameSummary, watchFor:candidate.watchFor,
    venueFit:candidate.venueFit, stake:candidate.stake, payoff:candidate.payoff,
    shootBrief:candidate.shootBrief,ideaReviewVersion:candidate.ideaReviewVersion,
    venueStatus:candidate.venueStatus, venueReason:candidate.venueReason, venueSourceId:candidate.venueSourceId,
    platforms:candidate.platforms, queue:candidate.queue, confidence:candidate.confidence,
    sourceIds:evidence.map(item=>item.id),
  }};
}
export function selectedDirectionText(original:string,candidate:Candidate) {
  return [original,"SELECTED CREATIVE DIRECTION (proposed, not filmed results)",candidate.idea,
    `Participant: ${candidate.participant ?? "Confirm with creator"}`,
    `Location: ${candidate.location ?? "Confirm with creator"}`,
    `Challenge: ${candidate.game ?? candidate.angle ?? candidate.idea}`,
    `Stake: ${candidate.stake ?? "Not specified"}`,`Payoff: ${candidate.payoff ?? "Not yet filmed"}`,
    `Watch for: ${candidate.watchFor ?? ""}`,`Venue fit: ${candidate.venueFit ?? ""}`,
    `Opening hook: ${candidate.hook ?? ""}`,
    ...(candidate.shootBrief?[`Human tension: ${candidate.shootBrief.humanTension}`,`Viewer takeaway to capture, not a verified result: ${candidate.shootBrief.viewerTakeaway}`,`Before shooting:\n${candidate.shootBrief.shootChecks.map(check=>`- ${check}`).join("\n")}`,
      ...(candidate.shootBrief.storyEngine?[`APPROVED IDEA STORY ENGINE (creative hypotheses, not measured results):\n${JSON.stringify(candidate.shootBrief.storyEngine)}\nKeep this opening, actual choice and reveal coherent with the selected game; do not invent extra mechanics or force save/share CTAs.`]:[])]:[])].join("\n\n");
}

/** Older Radar projects stored only the headline in originalIdea. Recover the
 * exact saved selection for every specialist, not a fresh/invented direction. */
export function planIdeaContext(original:string,candidate:unknown){
  if(original.includes("SELECTED CREATIVE DIRECTION (proposed, not filmed results)"))return original;
  const parsed=radarCandidateSchema.safeParse(candidate);
  return parsed.success?selectedDirectionText(original,parsed.data):original;
}
