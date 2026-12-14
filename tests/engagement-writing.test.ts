import {describe,it,expect} from "vitest";
import {engagementWritingSchema,engagementBriefLines,inspectEngagementCopy,inspectEngagementWriting} from "@/domain/engagement-writing";
import {growthLayerSchema,engagementDraftSchema,masterPlanSchema} from "@/domain/plan-schema";
import {testPlan} from "./fixtures/crew-plan";

const writing={version:1 as const,hookPromise:"Can each friend recommend without saying the dish name?",payoff:"Capture the real turns and actual result rather than scripting a winner.",commentReason:"Viewers can name their own dish without needing research.",pinnedCommentDraft:"The equal turns rule stays visible; which dish name would be hardest to avoid?"};
function plan(){
  return {...structuredClone(testPlan),engagement:{scriptLine:testPlan.script[2].dialogue,scriptPlacement:"During the real turns",intent:"Invite the viewer's dish choice",matchSignals:["dish","name","favourite"],replyGoal:"Respond to the actual chosen dish",sampleReply:"That dish would be difficult to describe!",dmGuidance:"No requested-link or automatic DM capability confirmed.",mode:"draft_only" as const,writing:{...writing}}};
}
describe("engagement-first scripting",()=>{
  it("preserves old projects while requiring an explained writing strategy for fresh generation",()=>{
    expect(masterPlanSchema.safeParse(testPlan).success).toBe(true);
    const {writing:_writing,...legacy}=plan().engagement;
    expect(growthLayerSchema.shape.engagement.safeParse(legacy).success).toBe(true);
    expect(engagementDraftSchema.safeParse(legacy).success).toBe(false);
    expect(engagementDraftSchema.safeParse(plan().engagement).success).toBe(true);
  });
  it("accepts one truthful easy invitation with a distinct optional pinned draft",()=>{
    expect(inspectEngagementWriting(plan())).toEqual([]);
    expect(engagementWritingSchema.safeParse({...writing,pinnedCommentDraft:undefined}).success).toBe(true);
  });
  it("does not mistake an opening curiosity question for an audience invitation",()=>{
    const value=plan();value.engagement.scriptLine=value.selectedHook;
    expect(inspectEngagementWriting(value).join(" ")).toContain("opening hook alone");
  });
  it("requires the intended single invitation to appear exactly in the dialogue",()=>{
    const value=plan();value.engagement.scriptLine="Which completely different dish would you choose?";
    expect(inspectEngagementWriting(value).join(" ")).toContain("exactly in the spoken script");
  });
  it("does not allow the pinned draft to duplicate the spoken or posted CTA",()=>{
    const value=plan();value.engagement.writing.pinnedCommentDraft=value.engagement.scriptLine;
    expect(inspectEngagementWriting(value).join(" ")).toContain("not repeat");
  });
  it.each(["Comment LOC and I will send it to your DM.","Type 'LINK' for the episode.","LOC comment karo, DM mein bhej dunga.","I will instantly send the address to your DM.","I'll DM you the location.","Comment below and we will send the link.","DM me for the address."])("blocks unconfirmed keyword or DM fulfilment: %s",text=>{
    expect(inspectEngagementCopy(text).join(" ")).toContain("confirmed capability for this exact video");
  });
  it("does not turn a normal location choice question or no-DM notice into a delivery promise",()=>{
    expect(inspectEngagementCopy("Comment your favourite location for our next walk?")).toEqual([]);
    expect(inspectEngagementCopy("We won't send anything to your DM.")).toEqual([]);
    expect(inspectEngagementCopy("Please DM your personal feedback if you prefer.")).toEqual([]);
  });
  it("only allows a requested-link promise when a trusted caller confirms this video's capability",()=>{
    expect(inspectEngagementCopy("Comment LOC and I will send it to your DM.",{requestedLinkReplyConfirmed:true})).toEqual([]);
  });
  it.each(["Guaranteed viral video!","100% reach boost!","Tag 3 friends to play.","Like and share and follow for the answer.","100 likes and I will do a ₹50 challenge."])("rejects bait, guarantees or unapproved engagement-threshold commitments: %s",text=>{
    expect(inspectEngagementCopy(text).length).toBeGreaterThan(0);
  });
  it("keeps genuine viewer challenges explicitly unapproved with rules and follow-through",()=>{
    const challenge={status:"requires_creator_approval",invitation:"Suggest a voluntary dish-description attempt.",rules:"Each volunteer has one optional equal-length turn and can decline.",followThrough:"Capture the actual attempt and explain only the real result afterward.",boundaries:"No purchase, money, reward or personal data required; get consent."};
    expect(engagementWritingSchema.safeParse({...writing,challengeProposal:challenge}).success).toBe(true);
    expect(engagementWritingSchema.safeParse({...writing,challengeProposal:{...challenge,status:"approved"}}).success).toBe(false);
    expect(engagementWritingSchema.safeParse({...writing,challengeProposal:{...challenge,followThrough:""}}).success).toBe(false);
  });
  it("carries practical engagement into the editor export without confusing drafts and approved spoken text",()=>{
    const value=plan();
    value.engagement.writing={...value.engagement.writing,challengeProposal:{status:"requires_creator_approval",invitation:"A voluntary filmed attempt",rules:"Each volunteer has one equal turn and may decline.",followThrough:"Capture and show only the actual result if they consent.",boundaries:"No money, prize, pressure or personal data collection."}} as typeof value.engagement.writing;
    const brief=engagementBriefLines(value.engagement).join("\n");
    expect(brief).toContain(value.engagement.scriptLine);
    expect(brief).toContain(writing.hookPromise);
    expect(brief).toContain("PRIVATE DRAFT, not spoken or automatically posted");
    expect(brief).toContain("PROPOSAL ONLY; explicit creator approval required");
    expect(brief).toContain("Follow-through");
    expect(brief).toContain("not an extra stacked CTA");
    expect(engagementBriefLines()).toEqual([]);
  });
});
