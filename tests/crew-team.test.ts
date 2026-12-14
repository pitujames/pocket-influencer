import {beforeEach, describe, expect, it, vi} from "vitest";
import {testDNA, testIdea, testPlan} from "./fixtures/crew-plan";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
const {ask} = vi.hoisted(()=>({ask:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("ai",()=>({generateObject:ask}));
vi.mock("@/ai/model",()=>({createUserModel:()=>({})}));
vi.mock("@/crew/memory",()=>({memoryPrompt:()=>"No history supplied."}));
import {buildCrewPlan} from "@/crew/team";
const text="Dono ko ek frame mein rakho";
const strategy={audiencePromise:text,whyWatch:text,growthFocus:text,thumbnail:{frame:text,text:"Bill tera?",curiosity:text},experiment:{hypothesis:text,change:text,measure:text,comparison:"Pehle baseline collect karo"}};
const director={beforeShoot:[text,text],beats:[0,1,2,3].map(beat=>({beat,action:text,camera:text,audio:text})),backup:text};
const editor={beats:[0,1,2,3].map(beat=>({beat,keep:text,cut:text,sound:text,screenText:"",attentionRisk:text})),finalChecks:[text,text,text]};
const manager={nextMove:text,checkpoints:["creator","director","editor","seo"].map(owner=>({owner,action:text,doneWhen:text})),distribution:CONTENT_PLATFORMS.map(platform=>({platform,format:platform==="pinterest"?"pin":platform==="instagram"?"reel":platform==="snapchat"?"story":platform==="threads"?"post":"video",purpose:text,cut:text,releaseOffsetMinutes:0,timingBasis:"experiment"})),afterPublish:[text,text]};
const input={provider:"google" as const,key:"test-only",model:"test-only",dna:testDNA,idea:testIdea,plan:testPlan,memory:[]};
function queue(...objects:unknown[]){for(const object of objects)ask.mockResolvedValueOnce({object});}
beforeEach(()=>ask.mockReset());
describe("specialist quality and repair orchestration",()=>{
 it("repairs the director, not just the manager, when a beat is missing",async()=>{
   queue(strategy,{...director,beats:director.beats.map(b=>({...b,beat:0}))},editor,manager,{issues:[]},director,manager,{issues:[]});
   const crew=await buildCrewPlan(input);
   expect(crew.director.beats.map(b=>b.beat)).toEqual([0,1,2,3]);
   expect(ask.mock.calls[5][0].prompt).toContain("Repair the director");
   expect(ask).toHaveBeenCalledTimes(8);
 });
 it("uses independent editorial feedback to repair the responsible role",async()=>{
   queue(strategy,director,editor,manager,{issues:[{role:"editor",correction:"editor.beats: do not demand a second camera; use continuous two-shot."}]},editor,manager,{issues:[]});
   await buildCrewPlan(input);
   expect(ask.mock.calls[5][0].prompt).toContain("Repair the editor");
   expect(ask.mock.calls[5][0].prompt).toContain("second camera");
 });
 it("refuses an incoherent handoff after bounded repair",async()=>{
   const review={issues:[{role:"manager",correction:"Manager must use the same experiment as the strategy."}]};
   queue(strategy,director,editor,manager,review,manager,review,manager,review);
   await expect(buildCrewPlan(input)).rejects.toThrow("Team handoff did not align");
   expect(ask).toHaveBeenCalledTimes(9);
   expect(ask.mock.calls[5][0].prompt).toContain("PREVIOUS MANAGER TO REPAIR");
   expect(ask.mock.calls[5][0].prompt).toContain(JSON.stringify(manager));
 });
 it("sends primary voice, resource and truthful-baseline rules to every specialist",async()=>{
   queue(strategy,director,editor,manager,{issues:[]});await buildCrewPlan(input);
   for(const [request] of ask.mock.calls){expect(request.prompt).toContain("Hinglish");expect(request.prompt).toContain("One filming phone");expect(request.prompt).toContain("collect a baseline first");}
 });
});
