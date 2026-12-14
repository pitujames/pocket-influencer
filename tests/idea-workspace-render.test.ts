import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it,vi} from "vitest";
import type {RadarWorkspaceData} from "@/data/radar";
import {vetoStoryEngine} from "./fixtures/idea-story";
import {IDEA_REVIEW_VERSION} from "@/domain/idea-quality";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock("@/app/actions/projects",()=>({createOwnIdeaProjectAction:vi.fn(),selectRadarIdeaAction:vi.fn()}));
vi.mock("@/app/actions/idea-lab",()=>({shapeOwnIdeaAction:vi.fn()}));
vi.mock("@/app/actions/radar",()=>({refreshRadarAction:vi.fn()}));
import {IdeaWorkspace} from "@/components/IdeaWorkspace";
const candidate={id:"candidate",idea:"Dost apni safe pick badlega?",hook:"Teri pick, ek veto mera—bill kaun bharega?",whyNow:"Yeh original idea hai, live trend nahi.",dnaFit:"Yeh show ke format mein hai.",format:"Food challenge",platforms:["youtube" as const],sourceIds:[],origin:"ai_original" as const,queue:"build_next" as const,score:60,confidence:"low" as const};
const base:RadarWorkspaceData={signedIn:true,brainReady:true,dnaChanged:false,channel:{name:"Fictional show",languages:["Hinglish"],regions:["Local"],foodChallenge:true},health:[],evidence:[],run:{id:"run",payload:{query:"test",generatedAt:new Date().toISOString(),candidates:[candidate]}}};
describe("truthful idea card quality",()=>{
 it("labels older ideas and blocks selection without deleting their saved projects",()=>{
  const html=renderToStaticMarkup(createElement(IdeaWorkspace,{radar:base,selectedIdeas:[{id:"project",title:candidate.idea,idea:candidate.idea,stage:"idea",nextAction:"Build the plan",deadline:null,sourceKey:"run:candidate"}]}));
  expect(html).toContain("Earlier proposal · needs fresh review");expect(html).toContain("Selected projects stay unchanged");expect(html).toContain("Build the plan");
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^]*?Selected<\/button>/);
 });
 it("does not offer unselected legacy food ideas as freshly reviewed suggestions",()=>{
  const html=renderToStaticMarkup(createElement(IdeaWorkspace,{radar:base,selectedIdeas:[]}));
  expect(html).toContain("Update for fresh ideas");expect(html).not.toContain("Use this idea");
  expect(html).toContain("Choose Update above");expect(html).not.toMatch(/Load \d+ more/);
 });
 it("leads new cards with the full short hook and shows the practical brief",()=>{
  const shootBrief={humanTension:"Dost ki safe pick ko host ka ek veto badal sakta hai.",viewerTakeaway:"Actual order aur receipt capture karo, result pehle se invent mat karo.",shootChecks:["Consent aur availability confirm karo.","Menu aur actual bill cap agree karo.","Filming aur scoring rules lock karo."]};
  const radar={...base,run:{...base.run!,payload:{...base.run!.payload,candidates:[{...candidate,shootBrief:{...shootBrief,storyEngine:vetoStoryEngine},ideaReviewVersion:IDEA_REVIEW_VERSION}]}}};
  const html=renderToStaticMarkup(createElement(IdeaWorkspace,{radar,selectedIdeas:[]}));
  expect(html).toContain(candidate.hook);expect(html.indexOf("OPEN WITH")).toBeLessThan(html.indexOf("VIEWER GETS"));
  expect(html).toContain("Before you shoot");expect(html).toContain("Use this idea");expect(html).not.toContain("Earlier proposal");
 });
 it("does not impose food-show re-review on unrelated creator formats",()=>{
  const html=renderToStaticMarkup(createElement(IdeaWorkspace,{radar:{...base,channel:{...base.channel!,foodChallenge:false}},selectedIdeas:[]}));
  expect(html).toContain("Use this idea");expect(html).not.toContain("Earlier proposal");
 });
 it("prefills composer when initial idea or audience seed is provided",()=>{
  const html=renderToStaticMarkup(createElement(IdeaWorkspace,{radar:base,selectedIdeas:[],openComposer:true,initialIdea:"Audience requested spiciest momos dare",initialTitle:"Spiciest Momos"}));
  expect(html).toContain("Audience requested spiciest momos dare");
  expect(html).toContain("Spiciest Momos");
 });
});
