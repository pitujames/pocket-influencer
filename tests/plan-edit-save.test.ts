import {beforeEach,expect,it,vi} from "vitest";
vi.mock("@/data/generation-lease",()=>({withGenerationLease:async(_input:unknown,work:()=>Promise<unknown>)=>work()}));
import {testDNA,testPlan} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({reads:[] as any[][],ask:vi.fn(),save:vi.fn(),crew:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("ai",()=>({generateObject:state.ask}));
vi.mock("@/ai/model",()=>({createUserModel:()=>({})}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>({id:"owner"})}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"test-only"}));
vi.mock("@/crew/team",()=>({buildCrewPlan:state.crew}));
vi.mock("@/crew/memory",()=>({loadCrewMemory:async()=>[],memoryPrompt:()=>""}));
vi.mock("@/data/plan-revisions",()=>({savePlanRevision:state.save}));
vi.mock("@/db/client",()=>({databaseConfigured:true,db:{select:()=>{const c:any={from:()=>c,innerJoin:()=>c,where:()=>c,orderBy:()=>c,limit:async()=>state.reads.shift()??[]};return c;}}}));
import {updatePlanAction} from "@/app/actions/plan";
import {editorialReviewSchema} from "@/domain/packaging-review";
const projectId="c1b9a971-2ccf-429d-832c-779665c91b59",artifactId="4cd9932b-689d-4072-8769-cec5e8d90bca";
const input={projectId,artifactId,selectedTitle:"Dost ka actual bill kaun bharega?",selectedHook:testPlan.selectedHook,script:testPlan.script};
beforeEach(()=>{
 vi.clearAllMocks();
 state.reads=[[{revision:3,channelId:"channel",dna:testDNA,idea:"Friends play a food game for their agreed bill"}],[{id:artifactId,payload:testPlan}],[{provider:"google",model:"test",encryptedKey:"test"}],[]];
 state.ask.mockImplementation(async(args:any)=>args.schema===editorialReviewSchema?{object:{factualErrors:[],promiseMismatches:[],languageErrors:[],revisions:[],scores:{specificity:5,naturalVoice:5,curiosity:5,platformFit:5}}}:{object:{packages:testPlan.packages,engagement:{mode:"draft_only",scriptLine:testPlan.script[2].dialogue}}});
 state.save.mockResolvedValue({ok:true,artifactId:"saved"});
});
it("persists edited story and re-bound packages before a separate specialist request",async()=>{
 expect(await updatePlanAction(input)).toMatchObject({ok:true});
 const saved=state.save.mock.calls[0][0];
 expect(saved.expectedRevision).toBe(3);
 expect(saved.plan.teamPending).toBe(true);
 expect(saved.plan.crew).toBeUndefined();
 expect(saved.plan.selectedTitle).toBe(input.selectedTitle);
 expect(saved.plan.packages.every((p:any)=>p.sourceArtifactId===saved.artifactId)).toBe(true);
 expect(state.crew).not.toHaveBeenCalled();
});
it("does not replace the previous saved plan when package alignment fails",async()=>{
 state.ask.mockRejectedValueOnce(new Error("provider unavailable"));
 expect(await updatePlanAction(input)).toMatchObject({ok:false});
 expect(state.save).not.toHaveBeenCalled();
});
it("repairs malformed package output and still performs factual review before saving",async()=>{
 state.ask.mockRejectedValueOnce({name:"AI_NoObjectGeneratedError",cause:{name:"AI_TypeValidationError",cause:{issues:[{path:["engagement","matchSignals"],code:"too_small"}]}}});
 expect(await updatePlanAction(input)).toMatchObject({ok:true});
 expect(state.ask).toHaveBeenCalledTimes(3);
 expect(state.ask.mock.calls[1][0].prompt).toContain("engagement.matchSignals: too_small");
 expect(state.ask.mock.calls[2][0].schema).toBe(editorialReviewSchema);
 expect(state.save.mock.calls[0][0].plan.script).toEqual(input.script);
});
it("repairs duplicate platform titles before saving without changing creator edits",async()=>{
 const copied=testPlan.packages.map(p=>({...p,title:"Same copied platform title"}));
 state.ask.mockResolvedValueOnce({object:{packages:copied,engagement:{mode:"draft_only",scriptLine:testPlan.script[2].dialogue}}});
 expect(await updatePlanAction(input)).toMatchObject({ok:true});
 expect(state.ask).toHaveBeenCalledTimes(3);
 expect(state.ask.mock.calls[1][0].prompt).toContain("Platform titles were copied instead of adapted.");
 expect(state.ask.mock.calls[1][0].prompt).toContain("REPAIR THESE EXACT PREVIOUS PACKAGES");
 expect(state.ask.mock.calls[1][0].prompt).toContain("Same copied platform title");
 expect(state.save.mock.calls[0][0].plan.script).toEqual(input.script);
});
it("keeps the previous saved version when both package attempts fail validation",async()=>{
 state.ask.mockResolvedValue({object:{packages:testPlan.packages.slice(1),engagement:{mode:"draft_only",scriptLine:testPlan.script[2].dialogue}}});
 expect(await updatePlanAction(input)).toMatchObject({ok:false,error:expect.stringContaining("incomplete or duplicated")});
 expect(state.ask).toHaveBeenCalledTimes(2);
 expect(state.save).not.toHaveBeenCalled();
});
it("blocks a new invented winner after the creator edits their story",async()=>{
 state.ask.mockImplementation(async(args:any)=>args.schema===editorialReviewSchema?{object:{factualErrors:["Package invents a winner before filming"],promiseMismatches:[],languageErrors:[],revisions:[],scores:{specificity:3,naturalVoice:4,curiosity:4,platformFit:4}}}:{object:{packages:testPlan.packages,engagement:{mode:"draft_only",scriptLine:testPlan.script[2].dialogue}}});
 expect(await updatePlanAction(input)).toMatchObject({ok:false,error:expect.stringContaining("invents a winner")});
 expect(state.save).not.toHaveBeenCalled();
});
