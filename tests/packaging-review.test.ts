import { describe, expect, it } from "vitest";
import { inspectAudienceCopy, inspectBrief, reviewIssues, editorialBlockers } from "../src/domain/packaging-review";
import type { ChannelDNA, MasterPlan } from "../src/domain/contracts";
import { CONTENT_PLATFORMS } from "../src/domain/platforms";

const dna = { languages: ["Hinglish", "Hindi"] } as ChannelDNA;
function draft() {
  return { selectedTitle: "Rang chunega aaj ka khana 😳", selectedHook: "Aaj apna khana hum nahi chunenge", packages: CONTENT_PLATFORMS.map((platform, index) => ({ platform, title: `Rang ${index} nikla toh kya khayenge?`, hook: `Tum kya choose karoge ${index}?`, caption: `Aaj ka rang ${index} aur khana dono surprise hain`, description: `Tum batao is game mein kaunsa rang choose karoge ${index}?`, cta: "Tum batao kaunsa rang?" })) } as MasterPlan;
}
describe("expert packaging review", () => {
  it("checks each audience field, not just the overall language label", () => {
    const plan = draft();
    plan.packages[0].title = "Thane Colour Token Street Food Challenge";
    plan.packages[1].description = "Watch three friends pick their favourite spicy snacks.";
    const issues = inspectAudienceCopy(plan, dna).join(" ");
    expect(issues).toContain("youtube title");
    expect(issues).toContain("instagram description");
    expect(inspectAudienceCopy(draft(), dna)).toEqual([]);
  });
  it("allows English when DNA requests it", () => {
    expect(inspectAudienceCopy(draft(), { languages: ["English"] } as ChannelDNA)).toEqual([]);
  });
  it("rejects captions repeated as descriptions", () => {
    const plan = draft();
    plan.packages[0].description = plan.packages[0].caption;
    expect(inspectAudienceCopy(plan, dna).join(" ")).toContain("merely repeats");
  });
  it("does not silently pass basic descriptive copy or factual errors", () => {
    const review = { factualErrors: ["Red token rule is unsupported"], languageErrors: [], promiseMismatches: [], revisions: [], scores: { specificity: 2, naturalVoice: 4, curiosity: 2, platformFit: 4 } };
    expect(reviewIssues(review)).toHaveLength(3);
    expect(editorialBlockers(review)).toEqual(["Red token rule is unsupported"]);
    expect(editorialBlockers({...review,factualErrors:[],promiseMismatches:["Payoff contradicts the filmed result"]})).toEqual(["Payoff contradicts the filmed result"]);
    expect(editorialBlockers({...review,factualErrors:[]})).toEqual([]);
    expect(reviewIssues({ ...review, factualErrors: [], scores: { specificity: 4, naturalVoice: 4, curiosity: 5, platformFit: 4 } })).toEqual([]);
  });
  it("requires source quotes to exist and all six platform directions", () => {
    const brief = { facts: [{ fact: "Three friends", sourceQuote: "three friends" }], unknowns: [], audienceLanguage: "Hinglish", angles: [{ angle: "Random food choice", tension: "Cannot choose favourite", reason: "Audience knows the dilemma" }], selectedAngle: 0, platformDirections: CONTENT_PLATFORMS.map(platform => ({ platform, direction: "Use the choice dilemma" })) };
    expect(inspectBrief(brief, "three friends draw tokens")).toEqual([]);
    brief.facts[0].sourceQuote = "Rahul pays";
    expect(inspectBrief(brief, "three friends draw tokens")).toContain("Fact anchors must quote the raw idea exactly.");
  });
});
