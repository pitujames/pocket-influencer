import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("@/app/actions/media-handoff",()=>({saveMediaHandoffAction:vi.fn()}));
import {MediaHandoff} from "@/components/MediaHandoff";
import {MediaHandoffEntry} from "@/components/MediaHandoffEntry";
import {EMPTY_MEDIA_HANDOFF} from "@/domain/media-handoff";
const project={id:"00000000-0000-4000-8000-000000000000",title:"Real video",originalIdea:"An honest street food montage"};
it("shows a useful owner-only handoff without fake Drive or editor connection",()=>{
  const html=renderToStaticMarkup(createElement(MediaHandoff,{project,saved:null}));expect(html).toContain("owner only");expect(html).toContain("We have not connected Drive");expect(html).toContain("Editor access is gated; automatic Drive access is not connected");expect(html).toContain("Add and save a folder link");expect(html).not.toContain('href="https://drive.google.com');expect(html).toContain("Separate exports folder URL");expect(html).toContain("Editing brief");expect(html).toContain("Target date");expect(html).toContain("disabled");
});
it("opens only saved folder links and makes manual access/review boundaries visible",()=>{
  const html=renderToStaticMarkup(createElement(MediaHandoff,{project,saved:{id:project.id,revision:1,savedAt:"2026-10-27T00:00:00Z",handoff:{...EMPTY_MEDIA_HANDOFF,rawFolderUrl:"https://drive.google.com/drive/folders/rawFolder123456789",exportsFolderUrl:"https://drive.google.com/drive/folders/exportsFolder123456789",brief:"Real brief",references:"<script>untrusted()</script>"}}}));expect(html).toContain("Open raw footage in Drive");expect(html).toContain('rel="noopener noreferrer"');expect(html).toContain("access not verified");expect(html).toContain("does not grant access");expect(html).toContain("&lt;script&gt;");expect(html).not.toContain("<script>untrusted");
});
it("provides a project-specific discoverable Edit entry without promising editor login",()=>{
  const html=renderToStaticMarkup(createElement(MediaHandoffEntry,{projectId:project.id}));expect(html).toContain(`/handoff?project=${project.id}`);expect(html).toContain("Drive &amp; editor brief");expect(html).toContain("Editor access requires separate owner approval");
});
it("offers an explicit approved-plan import without replacing an existing human brief",()=>{
 const html=renderToStaticMarkup(createElement(MediaHandoff,{project,saved:{id:project.id,revision:2,savedAt:"2026-10-27T00:00:00Z",handoff:{...EMPTY_MEDIA_HANDOFF,brief:"My existing human edit instructions"}},approvedBrief:{artifactId:project.id,revision:3,text:"Suggested approved plan",truncated:true}}));
 expect(html).toContain("Use approved plan brief");expect(html).toContain("My existing human edit instructions");
 expect(html).toContain("shortened brief");expect(html).toContain("Nothing is generated, saved or approved automatically");
 expect(html).not.toContain('value="Suggested approved plan"');
});
