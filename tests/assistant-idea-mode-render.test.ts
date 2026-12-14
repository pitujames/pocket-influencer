import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("server-only",()=>({}));
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn(),push:vi.fn()})}));
vi.mock("@/app/actions/projects",()=>({createOwnIdeaProjectAction:vi.fn(),selectRadarIdeaAction:vi.fn()}));
vi.mock("@/app/actions/idea-lab",()=>({shapeOwnIdeaAction:vi.fn()}));
vi.mock("@/app/actions/radar",()=>({refreshRadarAction:vi.fn()}));
import {IdeaWorkspace} from "@/components/IdeaWorkspace";
import type {RadarWorkspaceData} from "@/data/radar";
const radar:RadarWorkspaceData={health:[],run:null,evidence:[],signedIn:true,channel:{name:"Demo",languages:["English"],regions:["Test"]},brainReady:false,dnaChanged:false};
it("shows an assistant-specific next step instead of asking a Pro-mode user to connect an API",()=>{
 const html=renderToStaticMarkup(createElement(IdeaWorkspace,{selectedIdeas:[],radar,assistantMode:true}));
 expect(html).toContain("Ideas with Companion");
 expect(html).toContain("Connecting and checklist comparison run no model");
 expect(html).toContain("Create with Companion");
 expect(html).toContain("Assistant mode · use the task above");
 expect(html).not.toContain(">Connect your AI Brain<");
 expect(html).toContain("save your own rough idea below without an AI request");
});
it("gives an actionable Pro refresh link for older/DNA-changed ideas, never a disabled API update instruction",()=>{
 const old:RadarWorkspaceData={...radar,dnaChanged:true,channel:{...radar.channel!,foodChallenge:true},run:{id:"test",payload:{query:"Old research",generatedAt:"2026-10-20T00:00:00Z",candidates:[{id:"old",idea:"Old card game proposal",whyNow:"Earlier idea",dnaFit:"Earlier channel fit",format:"food game",platforms:["youtube"],sourceIds:[],origin:"ai_original",queue:"build_next",score:50,confidence:"low"}]}}};
 const html=renderToStaticMarkup(createElement(IdeaWorkspace,{selectedIdeas:[],radar:old,assistantMode:true}));
 expect(html).toContain("Find ideas with Companion");expect(html).toContain("Needs fresh review");expect(html).toContain("/settings/assistant?task=ideas#assistant-task");expect(html).not.toContain("Choose Update");expect(html).not.toContain('>Update</button>');
});
