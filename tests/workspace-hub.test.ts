import {expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/link",()=>({default:({children,href,...props}:any)=>createElement("a",{href,...props},children)}));
vi.mock("@/app/actions/channel-intelligence",()=>({refreshChannelAnalyticsAction:vi.fn()}));
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn()})}));
import {WORKSPACE_SECTIONS,WORKSPACE_TOOLS,workspaceSectionForPath,workspaceToolHref} from "@/domain/workspace-sections";
import {WorkspaceHub} from "@/components/WorkspaceHub";
import {hubFixture} from "@/app/dev-preview/workspace-ui/hub-fixture";

it("keeps all existing creator features reachable under five categories",()=>{
 expect(WORKSPACE_SECTIONS).toHaveLength(5);
 const hrefs=Object.values(WORKSPACE_TOOLS).flat().map(row=>row.href.split("?")[0]);
 for(const href of ["/accounts","/foundation","/settings/storage","/settings/assistant","/settings/assistant/companion","/settings/brain","/settings/readiness","/ideas","/discover","/plan","/edit","/handoff","/publish","/comments","/engage","/settings/scheduler","/settings/automation","/analytics","/learn"])expect(hrefs).toContain(href);
 const tasks=Object.values(WORKSPACE_TOOLS).flat().flatMap(row=>row.task?[row.task]:[]);
 for(const task of ["ideas","hooks","research","plan","publish","engage","learn"])expect(tasks).toContain(task);
});
it("keeps the three exact idea entry points and all assistant choices in the same existing workspace",()=>{
 expect(WORKSPACE_TOOLS.ideas.slice(0,3).map(row=>row.title)).toEqual(["I need an idea","I have an idea","Best outliers in my niche"]);
 const tool=WORKSPACE_TOOLS.planning[2],href=workspaceToolHref(tool,{channelId:"owned-channel",projectId:"owned-project"});
 expect(href).toBe("/settings/assistant?task=publish&channel=owned-channel&project=owned-project");
 expect(workspaceToolHref(WORKSPACE_TOOLS.publishing[0],{})).toBe("/edit?mode=direct");
});
it("does not silently open another video's planning/reply/result controls",()=>{
 for(const section of ["planning","publishing","growth"] as const){
  const html=renderToStaticMarkup(createElement(WorkspaceHub,{section,data:hubFixture}));
  expect(html).toContain("Select a video above");expect(html).not.toContain('href="/plan"');expect(html).not.toContain('href="/learn"');expect(html).not.toContain('href="/engage"');
 }
});
it("carries the exact selected project through every plan and release action",()=>{
 const id=hubFixture.projects[0].id;
 const html=renderToStaticMarkup(createElement(WorkspaceHub,{section:"planning",data:{...hubFixture,projectId:id}}));
 expect(html).toContain(`/plan?project=${id}`);expect(html).toContain(`/handoff?project=${id}`);expect(html).toContain(`task=publish&amp;channel=${hubFixture.channel.id}&amp;project=${id}`);expect(html).not.toContain("Select a video above");
});
it("separates saved grants, external assistant usage and actual delivery acceptance",()=>{
 const html=renderToStaticMarkup(createElement(WorkspaceHub,{section:"connections",data:hubFixture}));
 for(const phrase of ["Permission saved","Work in progress","Channel performance health","NEXT SCHEDULED POST","not lifetime account totals","No active API","Google Drive"])expect(html).toContain(phrase);
 expect(html).not.toContain("All systems operational");expect(html).not.toContain("Pro connected");
});
it("shows pending cloud schedules as pending, with the exact date and platform",()=>{
 const html=renderToStaticMarkup(createElement(WorkspaceHub,{section:"growth",data:hubFixture}));
 expect(html).toContain('id="content-calendar"');expect(html).toContain("Saved · awaiting preparation");expect(html).toContain("YouTube");expect(html).toContain("10 Nov");expect(html).not.toContain("Provider schedule confirmed");
});
it("maps direct tools back to their owning section",()=>{
 expect(workspaceSectionForPath("/settings/assistant/advanced")).toBe("connections");expect(workspaceSectionForPath("/comments")).toBe("publishing");expect(workspaceSectionForPath("/learn")).toBe("growth");expect(workspaceSectionForPath("/workspace/planning")).toBe("planning");expect(workspaceSectionForPath("/workspace/unknown")).toBeUndefined();
});
