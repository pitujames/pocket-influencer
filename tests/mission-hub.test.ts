import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";

vi.mock("next/link",()=>({default:({children,href,...props}:any)=>createElement("a",{href,...props},children)}));
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn(),refresh:vi.fn()})}));
vi.mock("@/app/actions/direct-publish",()=>({createDirectUploadAction:vi.fn()}));
vi.mock("@/app/actions/delete-project",()=>({deleteProjectAction:vi.fn()}));

import {ProjectLibrary} from "@/components/ProjectLibrary";
import {DirectUploadStart} from "@/components/DirectUploadStart";
import {ShootSheet} from "@/components/ShootSheet";
import {testPlan} from "./fixtures/crew-plan";
import {callSheet} from "@/domain/call-sheet";

const sampleProjects=[
  {
    id:"proj-1111-2222-3333-444444444444",
    title:"Naam Bola Toh Bill Tera! 🍽️",
    stage:"plan" as const,
    nextAction:"Review the 6-beat shoot sheet, then film on location",
    updatedAt:new Date("2026-11-10T10:00:00Z").toISOString(),
    direct:false,
    thumbnailUrl:null
  },
  {
    id:"proj-5555-6666-7777-888888888888",
    title:"₹220 Ki Sushi, Wasabi Ka Jhatka!",
    stage:"publish" as const,
    nextAction:"Scheduled to publish",
    updatedAt:new Date("2026-11-09T10:00:00Z").toISOString(),
    direct:true,
    thumbnailUrl:null
  }
];

it("renders the active mission hero card with quick shoot actions on project library",()=>{
  const html=renderToStaticMarkup(createElement(ProjectLibrary,{projects:sampleProjects}));
  expect(html).toContain("CURRENT ACTIVE MISSION");
  expect(html).toContain("Naam Bola Toh Bill Tera! 🍽️");
  expect(html).toContain("Continue Mission");
  expect(html).toContain("Phone Shoot Sheet");
  expect(html).toContain('href="/plan/call-sheet?project=proj-1111-2222-3333-444444444444"');
  expect(html).toContain("Delete Project");
});

it("renders empty state when there are no projects",()=>{
  const html=renderToStaticMarkup(createElement(ProjectLibrary,{projects:[]}));
  expect(html).toContain("Start your first video.");
  expect(html).toContain("Start with an idea");
  expect(html).toContain("Upload a video");
});

it("renders 1-tap presets and cancel button in direct upload start",()=>{
  const html=renderToStaticMarkup(createElement(DirectUploadStart));
  expect(html).toContain("1-Tap TASTE &amp; DARE Presets");
  expect(html).toContain("₹500 Thane Street Food Battle");
  expect(html).toContain("Subscriber&#x27;s Favourite Spot");
  expect(html).toContain("Cancel");
  expect(html).toContain('href="/projects"');
});

it("renders interactive beat checklist and filmed progress counter in shoot sheet",()=>{
  const sheet=callSheet({title:"Naam bola toh bill tera!",approved:true,plan:testPlan,creator:null});
  const html=renderToStaticMarkup(createElement(ShootSheet,{sheet,projectId:"proj-1111-2222-3333-444444444444"}));
  expect(html).toContain("Filmed 0 / 4 beats");
  expect(html).toContain("Tap to tick");
  expect(html).toContain("Copy for WhatsApp");
  expect(html).toContain("Print / Save PDF");
});
