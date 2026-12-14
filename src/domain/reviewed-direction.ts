import { randomUUID } from "node:crypto";
import type { SourceEvidence } from "./contracts";
import { opportunityScore, radarCandidateSchema } from "./radar";

/** Model drafts are proposals, not stored artifacts: assign identity and compute
 * the score on the server. Never let a model manufacture evidence identifiers. */
export function materializeDirection(draft: unknown, evidence: SourceEvidence[]) {
  const candidate = radarCandidateSchema.parse({...(draft as object), id:randomUUID(), score:0});
  const sources = new Map(evidence.map(item => [item.id,item]));
  if (candidate.sourceIds.some(id => !sources.has(id))) throw new Error("Direction cites unavailable evidence");
  if (candidate.origin === "trend_backed" && !candidate.sourceIds.length) throw new Error("Trend direction requires evidence");
  if (candidate.venueSourceId && !candidate.sourceIds.includes(candidate.venueSourceId)) throw new Error("Venue is not cited");
  const diversity = new Set(candidate.sourceIds.map(id => sources.get(id)?.platform)).size;
  return {...candidate, score:candidate.scoreBreakdown ? opportunityScore(candidate.scoreBreakdown,candidate.sourceIds.length,candidate.origin,diversity) : 0};
}
