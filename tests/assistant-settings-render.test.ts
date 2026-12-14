import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
import {AssistantSettings} from "@/components/AssistantSettings";
const now=Date.parse("2026-10-26T10:00:00Z");
const channels=[{id:"owned-channel",name:"Demo Channel"}];
const connection={id:"unique-connection-1",label:"My assistant",channelId:"owned-channel",createdAt:"2026-10-26T09:00:00Z",expiresAt:"2026-11-02T09:00:00Z",revoked:false};
const render=(props:Partial<Parameters<typeof AssistantSettings>[0]>={})=>renderToStaticMarkup(createElement(AssistantSettings,{channels,connections:[],enabled:true,mode:false,now,...props}));
it("shows three actionable stages without implying native login or acceptance was verified",()=>{
 const html=render();
 expect(html).toContain("Choose channel");expect(html).toContain("Open your assistant");expect(html).toContain("Create &amp; review");
 expect(html).toContain("Download starter kit (ZIP)");
 expect(html).toContain("Copy task for my assistant");
 expect(html).toContain("does not verify your Google account");
 expect(html).toContain("This only prepares a dedicated workspace");
 expect(html).toContain("START-HERE.md");
 expect(html).toContain("agy");
 expect(html).not.toContain("connected successfully");
});
it("does not force an existing authorized channel to recreate a one-time secret",()=>{
 const html=render({connections:[connection],mode:true});
 expect(html).toContain("already authorized");
 expect(html).toContain("Keep using your existing private connection file");
 expect(html).toContain("Need a new connection file?");
 expect(html).toContain("My assistant · unique-c");
 expect(html).not.toContain("Download connection.json");
 expect(html).not.toContain("cc_assistant_");
});
it("uses the owned project channel from a contextual handoff",()=>{
 const html=render({channels:[...channels,{id:"second-channel",name:"Second Channel"}],projects:[{id:"selected-project",title:"Selected idea",channelId:"second-channel",stage:"idea"}],initialTask:"plan",initialProjectId:"selected-project"});
 expect(html).toContain('value="second-channel" selected=""');
 expect(html).toContain('value="selected-project" selected=""');
 expect(html).toContain("channelId: second-channel");
 expect(html).toContain("projectId: selected-project");
});
it("does not prepare a plan replacement for a published project supplied in the URL",()=>{
 const html=render({projects:[{id:"released-project",title:"Released video",channelId:"owned-channel",stage:"learn"}],initialTask:"plan",initialProjectId:"released-project"});
 expect(html).toContain("Keep its release unchanged");
 expect(html).not.toContain("projectId: released-project");
 expect(html).toContain('disabled=""');
});
it("handles expired, revoked, no-channel and unavailable pilot states honestly",()=>{
 expect(render({connections:[{...connection,expiresAt:"2026-10-20T10:00:00Z"}],mode:true})).toContain("Expired · create a new connection");
 expect(render({connections:[{...connection,revoked:true}],mode:true})).toContain("Revoked · this connection");
 const empty=render({channels:[],enabled:false});
 expect(empty).toContain("Set up Channel DNA");expect(empty).toContain("Starter kit · pilot access required");
 expect(empty).toContain("This account is not in the private pilot");
});
