import {beforeEach,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
const location=vi.hoisted(()=>({path:"/edit",query:new URLSearchParams()}));
vi.mock("next/navigation",()=>({usePathname:()=>location.path,useSearchParams:()=>location.query}));
vi.mock("next/link",()=>({default:({children,href,...props}:any)=>createElement("a",{href,...props},children)}));
vi.mock("@/lib/auth-client",()=>({authClient:{signOut:vi.fn()}}));
import {AppShell,type ShellWorkspace} from "@/components/AppShell";
const project={id:"owned-project",title:"My uploaded video",stage:"edit" as const,nextAction:"Review the edit",updatedAt:"2026-10-28T10:00:00Z",direct:true};
const workspace:ShellWorkspace={user:{name:"Creator",email:"creator@example.test"},projects:[project]};
const render=(value=workspace)=>renderToStaticMarkup(createElement(AppShell,{workspace:value,children:createElement("main",null,"Page content")}));
beforeEach(()=>{location.path="/edit";location.query=new URLSearchParams();});
it("keeps the current project on every direct-upload stage link while omitting skipped stages",()=>{
 const html=render();const workflow=html.match(/aria-label="Project workflow"[\s\S]*?<\/nav>/)![0];
 for(const stage of ["edit","publish","engage","learn"])expect(workflow).toContain(`/${stage}?project=owned-project`);
 expect(workflow).not.toContain('/plan');expect(workflow).not.toContain('/ideas');
});
it("does not substitute the latest project for an unresolved explicit project ID",()=>{
 location.query=new URLSearchParams({project:"foreign-or-missing"});const html=render();
 expect(html).not.toContain('class="workspace-project-title"');
 expect(html).not.toContain('/publish?project=owned-project');
 expect(html).not.toContain('/publish?project=foreign-or-missing');
});
it("retains plan stages for an idea-led project and marks the selected page",()=>{
 location.path="/plan";const html=render({...workspace,projects:[{...project,direct:false,stage:"plan"}]});
 expect(html).toContain('href="/plan?project=owned-project" aria-current="page"');
 expect(html).toContain('href="/ideas"');expect(html).toContain('Skip to page content');
});
it("leaves the public landing page outside signed-in workspace chrome",()=>{
 location.path="/";const html=render({user:null,projects:[]});
 expect(html).toContain("Page content");expect(html).not.toContain("Workspace sidebar");
});
it("uses the same five groups on every page and preserves selected project context",()=>{
 location.path="/plan";location.query=new URLSearchParams({project:project.id});
 const html=render({...workspace,projects:[{...project,direct:false,stage:"plan"}]}),nav=html.match(/aria-label="Main navigation"[\s\S]*?<\/nav>/)![0];
 for(const section of ["connections","ideas","planning","publishing","growth"])expect(nav).toContain(`/workspace/${section}?project=${project.id}`);
 expect(nav).toContain(`href="/workspace/planning?project=${project.id}" aria-current="page"`);
 expect(nav).not.toContain('href="/accounts"');expect(nav).not.toContain('href="/discover"');
});
it("keeps AI analysis and reply drafting in their actual workspace group",()=>{
 location.path="/settings/assistant";location.query=new URLSearchParams({task:"learn"});
 expect(render()).toContain('href="/workspace/growth" aria-current="page"');
 location.query=new URLSearchParams({task:"engage"});expect(render()).toContain('href="/workspace/publishing" aria-current="page"');
});
