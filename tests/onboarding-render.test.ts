import {beforeEach,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
const state=vi.hoisted(()=>({workspace:null as any,assistantMode:false}));
vi.mock("server-only",()=>({}));
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn(),refresh:vi.fn()})}));
vi.mock("next/link",()=>({default:({children,href,...props}:any)=>createElement("a",{href,...props},children)}));
vi.mock("@/data/plan",()=>({loadPlanWorkspace:async()=>state.workspace}));
vi.mock("@/components/ReviewedTeamBrief",()=>({ReviewedTeamBrief:()=>null}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>({id:"owned-user",email:"owner@example.test"})}));
vi.mock("@/assistant/state",()=>({subscriptionMode:async()=>state.assistantMode}));
vi.mock("@/app/actions/foundation",()=>({saveFoundationAction:vi.fn()}));
vi.mock("@/app/actions/plan",()=>({approvePlanAction:vi.fn(),enhancePlanAction:vi.fn(),generatePlanAction:vi.fn(),updatePlanAction:vi.fn(),upgradePackagingAction:vi.fn()}));
vi.mock("@/app/actions/crew",()=>({alignCrewAction:vi.fn()}));
import Plan from "@/app/plan/page";
import {FoundationForm} from "@/components/FoundationForm";
import {testPlan} from "./fixtures/crew-plan";
beforeEach(()=>{state.workspace=null;state.assistantMode=false;});
it("shows an empty first-time DNA form without importing another creator's defaults",()=>{
 const html=renderToStaticMarkup(createElement(FoundationForm));
 expect(html).toContain("Complete your Channel DNA");
 expect(html).toContain("0/5 added");
 expect(html).toContain("Save &amp; connect accounts");
 expect(html).not.toContain('value="TASTE &amp; DARE"');
 expect(html).not.toContain("Maximum added");
});
it("never exposes generation for a query ID that did not resolve to an owned project",async()=>{
 const html=renderToStaticMarkup(await Plan({searchParams:Promise.resolve({project:"11111111-1111-4111-8111-111111111111"})}));
 expect(html).toContain("Select an idea first");
 expect(html).not.toContain("Build coordinated plan");
});
it("lets a new owned idea start planning without requiring an existing artifact",async()=>{
 state.workspace={project:{id:"11111111-1111-4111-8111-111111111111",title:"My first real idea"},artifactId:null,plan:null,approved:false};
 const html=renderToStaticMarkup(await Plan({searchParams:Promise.resolve({project:state.workspace.project.id})}));
 expect(html).toContain("My first real idea");
 expect(html).toContain("Build coordinated plan");
 expect(html).not.toContain("Select an idea first");
});
it("hands an owned project to the native assistant in Pro mode without exposing an API generation button",async()=>{
 state.assistantMode=true;
 state.workspace={project:{id:"11111111-1111-4111-8111-111111111111",title:"Owned Pro idea"},artifactId:null,plan:null,approved:false};
 const html=renderToStaticMarkup(await Plan({searchParams:Promise.resolve({project:state.workspace.project.id})}));
 expect(html).toContain("Owned Pro idea");
 expect(html).toContain("Develop with Companion");
 expect(html).toContain("task=plan&amp;project=11111111-1111-4111-8111-111111111111#assistant-task");
 expect(html).not.toContain("Build coordinated plan");
 expect(html).toContain("API generation is separate and explicitly approved");
});
it("keeps Pro plan review and approval while replacing API-only edit, crew and upgrade controls",async()=>{
 state.assistantMode=true;
 state.workspace={project:{id:"11111111-1111-4111-8111-111111111111",title:"Owned Pro idea"},artifactId:"artifact",plan:testPlan,approved:false};
 const html=renderToStaticMarkup(await Plan({searchParams:Promise.resolve({project:state.workspace.project.id})}));
 expect(html).toContain("Revise with Companion");
 expect(html).toContain("Review with Companion");
 expect(html).toContain("Approve &amp; continue to Edit");
 expect(html).not.toContain(">Build my team brief<");
 expect(html).not.toContain(">Upgrade packaging<");
 expect(html).not.toContain(">Edit plan<");
});
