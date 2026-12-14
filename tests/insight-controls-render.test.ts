import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn(),push:vi.fn()})}));
vi.mock("@/app/actions/insights",()=>({syncEngagementAction:vi.fn(),postReplyAction:vi.fn(),allowReplyRetryAction:vi.fn(),saveReplyDraftAction:vi.fn()}));
import {EngageWorkspace} from "@/components/EngageWorkspace";
import {InsightSyncStatus} from "@/components/InsightSyncStatus";
import {InsightProjectPicker} from "@/components/InsightProjectPicker";
import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
it("shows persistent platform status, original post and save-before-send controls",()=>{
 const html=renderToStaticMarkup(createElement(EngageWorkspace,{projectId:"project",projectTitle:"An actual episode",hasPublished:true,comments:[{id:"comment",platform:"instagram",authorName:"Viewer",body:"🔥",replied:false,replyDraft:"Agli baar tumhe bhi bula lenge game ke liye!",priority:1,postUrl:"https://instagram.com/reel/example"}],syncReport:{checkedAt:"2026-10-23T18:00:00Z",platforms:[{platform:"instagram",status:"confirmed",count:1,message:"Top-level comments imported."}]}}));
 expect(html).toContain("Help me reply");expect(html).toContain("Save draft");expect(html).toContain("Open original post");expect(html).toContain("unapproved future promise");expect(html).toContain("instagram · confirmed");
});
it("does not call missing sync history a fresh successful check",()=>{
 expect(renderToStaticMarkup(createElement(InsightSyncStatus,{label:"Analytics"}))).toContain("No saved platform check yet");
});
it("links both results stages to the same selected published project",()=>{
 const html=renderToStaticMarkup(createElement(InsightProjectPicker,{projects:[{id:"one",title:"Episode one"},{id:"two",title:"Episode two"}],current:"two",stage:"learn"}))+renderToStaticMarkup(createElement(VideoWorkspaceNav,{projectId:"two",current:"results"}));
 expect(html).toContain("/engage?project=two");expect(html).toContain("/learn?project=two");expect(html).toContain("2");expect(html).toContain("Choose published video");
});
it("routes Pro-mode reply drafting to the selected project while keeping metrics/comment sync separate",()=>{
 const html=renderToStaticMarkup(createElement(EngageWorkspace,{projectId:"chosen-project",projectTitle:"Episode",comments:[],hasPublished:true,nativeMode:true}));
 expect(html).toContain("Sync comments");expect(html).toContain("Help me reply");
 expect(html).toContain("/settings/assistant?task=engage&amp;project=chosen-project");
 expect(html).not.toContain("Generate missing drafts · AI");expect(html).not.toContain("Generate missing drafts · AI");
});
