import {describe,it,expect,vi} from "vitest";
import {createHash} from "node:crypto";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {publishingBundle} from "@/domain/publishing-source";
import {destinationSummary,mediaChangesLocked,projectMediaPath,renditionUploadSchema} from "@/domain/video-renditions";
import {VideoDestinations} from "@/components/VideoDestinations";
import {testPlan} from "./fixtures/crew-plan";
vi.mock("server-only",()=>({}));
import {releaseFingerprint,hasReleaseApproval} from "@/integrations/release-context";
const sourceId="11111111-1111-4111-8111-111111111111",baseId="22222222-2222-4222-8222-222222222222",variantId="33333333-3333-4333-8333-333333333333";
const source={id:sourceId,kind:"master_plan",revision:1,approved:true,payload:testPlan};
const base={id:baseId,kind:"final_video",revision:1,approved:true,payload:{pathname:"final/project/full.mp4",sourceArtifactId:sourceId}};
const variant={id:variantId,kind:"video_rendition",revision:1,approved:true,payload:{sourceArtifactId:sourceId,baseVideoArtifactId:baseId,platforms:["youtube"],label:"Short cut",mode:"file",pathname:"rendition/project/short.mp4"}};
describe("backwards-compatible destination video mapping",()=>{
 it("preserves the exact legacy release fingerprint and base-only fallback",()=>{
  const current=publishingBundle([source,base])!;
  const stable=(value:unknown):unknown=>Array.isArray(value)?value.map(stable):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,stable(item)])):value;
  const historical=createHash("sha256").update(JSON.stringify(stable({sourceId,videoId:baseId,copyId:null,packages:testPlan.packages}))).digest("hex");
  expect(releaseFingerprint(current)).toBe(historical);expect(current.videos.every(item=>item.video?.id===baseId)).toBe(true);expect(current.renditionRevision).toBe(0);
 });
 it("does not carry an old variant onto a replacement base, but requires release review",()=>{
  const replacement={...base,id:"44444444-4444-4444-8444-444444444444",revision:2};
  const current=publishingBundle([source,base,variant,replacement])!;
  expect(current.videos.every(item=>item.video?.id===replacement.id)).toBe(true);expect(current.releaseReviewRequired).toBe(true);expect(hasReleaseApproval(current,[])).toBe(false);
 });
 it("never selects unapproved or wrong-source variants and respects highest revision",()=>{
  const first=publishingBundle([source,base,{...variant,approved:false}])!;expect(first.videos.every(item=>item.video?.id===baseId)).toBe(true);
  const next=publishingBundle([source,base,variant,{...variant,id:"wrong",revision:2,payload:{...variant.payload,sourceArtifactId:"55555555-5555-4555-8555-555555555555"}}])!;expect(next.videos.find(item=>item.platform==="youtube")?.video?.id).toBe(variantId);
 });
 it("renders an explicit destination, filename, fallback and exact private preview for every choice",()=>{
  const html=renderToStaticMarkup(createElement(VideoDestinations,{projectId:"project",items:destinationSummary(publishingBundle([source,base,variant])!.videos)}));
  expect(html).toContain("Which video goes where");expect(html).toContain("Short cut");expect(html).toContain("short.mp4");expect(html).toContain("Base final video");expect(html).toContain("full.mp4");expect(html).toContain("platform=youtube");expect(html).toContain('preload="none"');expect(html).not.toContain("https://");
 });
 it("bounds explicit targets and private project paths",()=>{
  const input={platforms:["youtube"],label:"Short cut",baseVideoArtifactId:baseId,expectedRevision:0};
  expect(renditionUploadSchema.safeParse(input).success).toBe(true);expect(renditionUploadSchema.safeParse({...input,platforms:["youtube","youtube"]}).success).toBe(false);
  expect(projectMediaPath("rendition/project/cut.mp4","project",true)).toBe(true);expect(projectMediaPath("rendition/foreign/cut.mp4","project",true)).toBe(false);expect(projectMediaPath("rendition/project/../foreign.mp4","project",true)).toBe(false);expect(projectMediaPath("rendition/project/cut.mp4","project")).toBe(false);
 });
 it("blocks active and historical confirmed deliveries without blocking plain draft state",()=>{
  expect(mediaChangesLocked([{status:"draft"},{status:"failed"}])).toBe(false);expect(mediaChangesLocked([{status:"needs_review"}])).toBe(true);expect(mediaChangesLocked([],[{type:"scheduled_publish",status:"pending"}])).toBe(true);expect(mediaChangesLocked([],[{type:"publish_attempt",status:"completed"}])).toBe(true);
 });
});
