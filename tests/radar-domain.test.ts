import { describe, expect, it } from "vitest";
import { opportunityScore, radarArtifactSchema } from "@/domain/radar";

const baseCandidate = {
  id: "idea-1",
  idea: "Blind taste test at a friend's favourite spot",
  whyNow: "A repeatable challenge built for this channel",
  dnaFit: "Uses local food, friendship and a bill-paying payoff",
  format: "challenge",
  platforms: ["youtube"],
  score: 91,
  confidence: "medium",
};

describe("Radar idea origins", () => {
  it("preserves the filming moment and venue prerequisites for the Plan handoff",()=>{
    const card={...baseCandidate,watchFor:"Final choice khulte hi pata chalega ki bill kaun bharega.",venueFit:"Friend ki proposed favourite jagah; menu aur filming permission pehle confirm karo."};
    const parsed=radarArtifactSchema.parse({query:"food",generatedAt:new Date().toISOString(),candidates:[card]});
    expect(parsed.candidates[0].watchFor).toBe(card.watchFor);
    expect(parsed.candidates[0].venueFit).toBe(card.venueFit);
  });
  it("accepts honest original ideas without fake source ids", () => {
    const parsed = radarArtifactSchema.parse({
      query: "food challenge",
      generatedAt: new Date().toISOString(),
      candidates: [{ ...baseCandidate, sourceIds: [], origin: "ai_original", queue: "build_next" }],
    });
    expect(parsed.candidates[0].origin).toBe("ai_original");
    expect(parsed.candidates[0].sourceIds).toEqual([]);
  });

  it("keeps older evidence-backed Radar rows compatible", () => {
    const parsed = radarArtifactSchema.parse({
      query: "food challenge",
      generatedAt: new Date().toISOString(),
      candidates: [{ ...baseCandidate, sourceIds: ["source-1"] }],
    });
    expect(parsed.candidates[0].origin).toBe("trend_backed");
    expect(parsed.candidates[0].queue).toBe("build_next");
  });

  it("ranks evidence-backed opportunities from explainable dimensions", () => {
    const score = opportunityScore({ demand: 85, momentum: 70, gap: 90, dnaFit: 95, feasibility: 80 }, 2, "trend_backed",2);
    expect(score).toBeGreaterThanOrEqual(85);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("caps confidence-like scores when only one source supports a trend",()=>{
    const score=opportunityScore({demand:100,momentum:100,gap:100,dnaFit:100,feasibility:100},4,"trend_backed",1);
    expect(score).toBe(82);
  });

  it("does not let unsupported originals inherit an inflated live-demand score", () => {
    const trend = opportunityScore({ demand: 90, momentum: 90, gap: 80, dnaFit: 80, feasibility: 80 }, 2, "trend_backed");
    const original = opportunityScore({ demand: 90, momentum: 90, gap: 80, dnaFit: 80, feasibility: 80 }, 0, "ai_original");
    expect(original).toBeLessThan(trend);
  });
});
