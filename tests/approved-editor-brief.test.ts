import {describe,it,expect} from "vitest";
import {approvedEditorBrief} from "@/domain/approved-editor-brief";
import {testPlan} from "./fixtures/crew-plan";

const record=(changes:Record<string,unknown>={})=>({id:"00000000-0000-4000-8000-000000000001",kind:"master_plan",revision:1,approved:true,payload:structuredClone(testPlan),...changes});
describe("approved plan to useful private editor handoff",()=>{
  it("includes the current approved script and edit direction without mutating or approving anything",()=>{
    const source=record(),before=JSON.stringify(source),brief=approvedEditorBrief([source]);
    expect(brief?.artifactId).toBe(source.id);expect(brief?.revision).toBe(1);expect(brief?.truncated).toBe(false);
    for(const beat of testPlan.script){expect(brief?.text).toContain(beat.dialogue);expect(brief?.text).toContain(beat.visual);}
    expect(brief?.text).toContain(testPlan.edit.pacing);expect(brief?.text).toContain("confirm rights");
    expect(brief?.text).toContain("not verification of footage");expect(brief?.text).toContain("No publishing or account access");
    expect(JSON.stringify(source)).toBe(before);
  });
  it("never falls back to an old approved plan after a newer unapproved revision",()=>{
    expect(approvedEditorBrief([record(),record({revision:2,approved:false})])).toBeNull();
  });
  it("does not substitute an old plan for a direct-upload project",()=>{
    expect(approvedEditorBrief([record(),record({kind:"direct_upload_brief",revision:1})])).toBeNull();
  });
  it.each([{payload:{unknownVersion:99}},{payload:{...testPlan,teamPending:true}},{approved:false}])("holds invalid or incomplete source %j",changes=>{
    expect(approvedEditorBrief([record(changes)])).toBeNull();
  });
  it("bounds a large brief and explicitly points back to the full plan",()=>{
    const plan=structuredClone(testPlan);plan.script[0].dialogue="A truthful extended private script. ".repeat(400);
    const result=approvedEditorBrief([record({payload:plan})]);
    expect(result?.truncated).toBe(true);expect(result!.text.length).toBeLessThanOrEqual(8000);
    expect(result?.text).toContain("Shortened to fit");expect(result?.text).toContain("does not approve the edit");
  });
  it("keeps optional pinned comments and challenges private rather than approved public offers",()=>{
    const plan=structuredClone(testPlan);plan.engagement={scriptLine:plan.script[2].dialogue,scriptPlacement:"After the turns",intent:"A relevant choice",matchSignals:["dish","food","choice"],replyGoal:"Discuss their choice",sampleReply:"Interesting pick!",dmGuidance:"No DMs are approved",mode:"draft_only",writing:{version:1,hookPromise:"Will the friends finish equal turns?",payoff:"Show only the actual result.",commentReason:"Viewers can choose a dish they know.",pinnedCommentDraft:"Which dish name would you find hardest to avoid?"}};
    const result=approvedEditorBrief([record({payload:plan})]);
    expect(result?.text).toContain("PRIVATE DRAFT, not spoken or automatically posted");
    expect(result?.text).toContain("No public reply, DM, pinned comment");
  });
});
