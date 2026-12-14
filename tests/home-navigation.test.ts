import {beforeEach,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
const state=vi.hoisted(()=>({signedIn:true,hasChannel:true,connections:4}));
vi.mock("@/data/home",()=>({loadHome:async()=>({user:state.signedIn?{name:"Test Creator"}:null,channel:state.hasChannel?{id:"channel"}:null,connections:state.connections})}));
vi.mock("next/link",()=>({default:({children,href,...props}:any)=>createElement("a",{href,...props},children)}));
import Home from "@/app/page";
beforeEach(()=>{state.signedIn=true;state.hasChannel=true;state.connections=4;});
it("offers exactly five complete workspaces without competing setup or project banners",async()=>{
 const html=renderToStaticMarkup(await Home());
 const paths=html.match(/aria-label="Your five workspaces"[\s\S]*?<\/nav>/)![0];
 expect([...paths.matchAll(/href="([^"]+)"/g)].map(match=>match[1])).toEqual(["/workspace/connections","/workspace/ideas","/workspace/planning","/workspace/publishing","/workspace/growth"]);
 for(const title of ["Connections &amp; health","Ideas","Planning","Post &amp; engage","Learn &amp; improve"])expect(paths).toContain(title);
 expect(html).not.toContain("Continue current project");expect(html).not.toContain("workflow progress");
});
it("shows a genuine saved-connection count and a single DNA entry for a new creator",async()=>{
 state.hasChannel=false;state.connections=0;const html=renderToStaticMarkup(await Home());
 expect(html).toContain('href="/foundation"');expect(html).toContain("Start with your Channel DNA");expect(html).toContain("0 of 7 social accounts connected");expect(html).not.toContain('aria-label="Workspace setup"');
});
it("keeps the anonymous landing page separate from the private home hub",async()=>{
 state.signedIn=false;const html=renderToStaticMarkup(await Home());expect(html).not.toContain('aria-label="Your five workspaces"');expect(html).toContain('/login');
});
