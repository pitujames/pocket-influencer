import {it,expect,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {callSheet,callSheetText} from "@/domain/call-sheet";
import {testPlan} from "./fixtures/crew-plan";

const state=vi.hoisted(()=>({workspace:null as any}));
vi.mock("server-only",()=>({}));
vi.mock("@/data/plan",()=>({loadPlanWorkspace:vi.fn(async()=>state.workspace)}));

import CallSheetPage from "@/app/plan/call-sheet/page";

it("exports the existing script, chosen opening and setup without generating new facts",()=>{const sheet=callSheet({title:"Fallback",approved:false,plan:testPlan,creator:null}),text=callSheetText(sheet);expect(sheet.hook).toBe(testPlan.selectedHook);expect(sheet.beats).toHaveLength(testPlan.script.length);expect(text).toContain("DRAFT");expect(text).toContain(testPlan.script[0].dialogue);expect(text).toContain(testPlan.script.at(-1)!.dialogue);expect(text).not.toContain("₹500");});
it("does not fabricate a timed story when a saved opening is incomplete",()=>{const sheet=callSheet({title:"Unfinished",approved:false,plan:null,creator:null});expect(sheet.beats).toHaveLength(0);expect(sheet.story).toContain("No timed story saved");expect(sheet.approved).toBe(false);});
it("renders unavailable when anonymous or foreign user attempts to view a call sheet",async()=>{
  state.workspace=null;
  const html=renderToStaticMarkup(await CallSheetPage({searchParams:Promise.resolve({project:"unowned-project-id"})}));
  expect(html).toContain("Shoot sheet unavailable");
  expect(html).toContain("Choose a saved plan from your own projects");
  expect(html).toContain('href="/projects"');
});
it("renders saved phone shoot sheet for owned plan with print and export actions",async()=>{
  state.workspace={project:{id:"owned-proj-123",title:"Naam bola toh bill tera!"},plan:testPlan,approved:true,creator:null};
  const html=renderToStaticMarkup(await CallSheetPage({searchParams:Promise.resolve({project:"owned-proj-123"})}));
  expect(html).toContain("Naam bola toh bill tera!");
  expect(html).toContain("Saved approved plan");
  expect(html).toContain("Say this first");
  expect(html).toContain("Print / Save PDF");
  expect(html).toContain("Copy for WhatsApp");
  expect(html).toContain("Teleprompter / Shoot Mode");
});
