import {beforeEach,expect,it,vi} from "vitest";
import {testPlan} from "./fixtures/crew-plan";
const {ask}=vi.hoisted(()=>({ask:vi.fn()}));
vi.mock("server-only",()=>({}));vi.mock("ai",()=>({generateObject:ask}));
import {generatePlanDraft} from "@/ai/plan-generation";
beforeEach(()=>ask.mockReset());
it("separates story and growth contracts and leaves packaging to the editor",async()=>{
 const {packages,...story}=testPlan;
 ask.mockResolvedValueOnce({object:story}).mockResolvedValueOnce({object:{}});
 const result=await generatePlanDraft({model:"test-model",provider:"google",system:"Test",prompt:"Test"});
 expect(result.object.packages).toEqual([]);
 expect(ask).toHaveBeenCalledTimes(2);
 expect(ask.mock.calls[0][0].schema.shape.crew).toBeUndefined();
 expect(ask.mock.calls[0][0].schema.shape.packages).toBeUndefined();
 expect(ask.mock.calls[1][0].prompt).toContain(testPlan.selectedHook);
});
