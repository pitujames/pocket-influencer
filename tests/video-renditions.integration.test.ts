import {beforeAll,afterAll,beforeEach,describe,it,expect,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA} from "./fixtures/crew-plan";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,user:{id:"rendition-owner"} as {id:string}|null,external:vi.fn(()=>{throw new Error("No network, storage upload or provider calls in this test");})}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
// Exercise the real route hooks against an isolated DB. Blob token signing and
// transfer are mocked; these tests never perform an upload or callback online.
vi.mock("@vercel/blob/client",()=>({handleUpload:async({body,...hooks}:any)=>body.phase==="token"?{token:await hooks.onBeforeGenerateToken(body.pathname,JSON.stringify(body.clientPayload))}:(await hooks.onUploadCompleted({blob:body.blob,tokenPayload:body.tokenPayload}),{completed:true})}));
import {POST as upload} from "@/app/api/video-upload/route";
import {approveReleaseAction} from "@/app/actions/release";
import {useBaseVideoAction} from "@/app/actions/video-renditions";
import {publishingBundle} from "@/domain/publishing-source";
import {hasReleaseApproval} from "@/integrations/release-context";
import {claimReviewedPublication} from "@/integrations/publish-claim";
import {loadOwnedPublishContext} from "@/integrations/publish-context";
let pg:PGlite,project:string,sourceId:string,baseId:string;
const request=(body:unknown)=>new Request("https://creatorcrew.test/api/video-upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
async function artifacts(){return state.db.select().from(schema.artifacts).where(eq(schema.artifacts.projectId,project));}
async function bundle(){return publishingBundle(await artifacts())!;}
async function token(platforms=["youtube"],expectedRevision=0){
 const response=await upload(request({phase:"token",pathname:`rendition/${project}/short.mp4`,clientPayload:{projectId:project,rendition:{platforms,label:"Shorter platform edit",baseVideoArtifactId:baseId,expectedRevision}}}));
 expect(response.status).toBe(200);return (await response.json()).token.tokenPayload as string;
}
async function complete(tokenPayload:string,name:string=randomUUID()){
 const blob={pathname:`rendition/${project}/${name}.mp4`,contentType:"video/mp4",url:`https://storage.invalid/${name}`,downloadUrl:`https://storage.invalid/${name}?download=1`};
 const response=await upload(request({phase:"complete",tokenPayload,blob}));expect(response.status).toBe(200);return blob;
}
async function approve(mediaRevision=0){
 const found=await artifacts(),current=publishingBundle(found)!;
 const previous=found.filter(item=>item.kind==="release_approval").sort((a,b)=>b.revision-a.revision)[0];
 return approveReleaseAction({projectId:project,sourceId,videoId:baseId,copyId:current.copyId,mediaRevision,expectedReleaseId:previous?.id??null,destinations:[{platform:"youtube",story:{mode:"off",headline:"A factual episode",message:"New episode is live",brand:"Test channel",linkSticker:false},requestedLinks:false}]});
}
beforeAll(async()=>{
 pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));
 state.db=drizzle(pg,{schema});vi.stubGlobal("fetch",state.external);
});
beforeEach(async()=>{
 await pg.exec('TRUNCATE "user" CASCADE');state.user={id:"rendition-owner"};state.external.mockClear();
 await state.db.insert(schema.users).values([{id:"rendition-owner",name:"Owner",email:"rendition-owner@example.test",emailVerified:true},{id:"rendition-other",name:"Other",email:"rendition-other@example.test",emailVerified:true}]);
 const [channel]=await state.db.insert(schema.channels).values({userId:state.user.id,name:testDNA.channelName,dna:testDNA}).returning();
 const [row]=await state.db.insert(schema.projects).values({channelId:channel.id,title:"One episode",originalIdea:"A factual finished video",stage:"publish",nextAction:"Review"}).returning();project=row.id;sourceId=randomUUID();baseId=randomUUID();
 await state.db.insert(schema.artifacts).values([{id:sourceId,projectId:project,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"One episode",description:"One factual finished episode with its complete original footage",language:"English"}},{id:baseId,projectId:project,kind:"final_video",revision:1,approved:true,payload:{pathname:`final/${project}/full.mp4`,contentType:"video/mp4",sourceArtifactId:sourceId}}]);
 const packages=(await bundle()).plan.packages;
 await state.db.insert(schema.artifacts).values({projectId:project,kind:"publish_copy",revision:1,approved:true,payload:{sourceArtifactId:sourceId,videoArtifactId:baseId,releaseReviewRequired:true,packages}});
});
afterAll(async()=>{vi.unstubAllGlobals();await pg.close();});

describe("one-project destination cuts with real isolated persistence",()=>{
 it("stores one base and a targeted cut; all remaining platforms retain the base",async()=>{
  await complete(await token(["youtube","instagram"]));const current=await bundle();
  const saved=(await artifacts()).filter(item=>item.kind==="video_rendition");expect(saved).toHaveLength(1);expect(saved[0].approved).toBe(true);
  expect((await artifacts()).filter(item=>item.kind==="final_video")).toHaveLength(1);expect(current.video?.id).toBe(baseId);
  for(const destination of current.videos)expect(destination.video?.id).toBe(["youtube","instagram"].includes(destination.platform)?saved[0].id:baseId);
  expect((await loadOwnedPublishContext("rendition-owner",project,"youtube"))?.videoId).toBe(saved[0].id);
  expect((await loadOwnedPublishContext("rendition-owner",project,"facebook"))?.videoId).toBe(baseId);
  expect(state.external).not.toHaveBeenCalled();
 });
 it("deduplicates a repeated upload completion without creating another rendition",async()=>{
  const payload=await token();await complete(payload,"duplicate");await complete(payload,"duplicate");
  expect((await artifacts()).filter(item=>item.kind==="video_rendition")).toHaveLength(1);expect((await bundle()).renditionRevision).toBe(1);
 });
 it("rejects non-owner, malformed targets and stale base snapshots before issuing an upload token",async()=>{
  const body={phase:"token",pathname:`rendition/${project}/short.mp4`,clientPayload:{projectId:project,rendition:{platforms:["youtube"],label:"Short edit",baseVideoArtifactId:baseId,expectedRevision:0}}};
  state.user={id:"rendition-other"};expect((await upload(request(body))).status).toBe(400);state.user={id:"rendition-owner"};
  expect((await upload(request({...body,clientPayload:{...body.clientPayload,rendition:{...body.clientPayload.rendition,platforms:["youtube","youtube"]}}}))).status).toBe(400);
  expect((await upload(request({...body,clientPayload:{...body.clientPayload,rendition:{...body.clientPayload.rendition,baseVideoArtifactId:randomUUID()}}}))).status).toBe(400);
  expect((await artifacts()).filter(item=>item.kind==="video_rendition")).toHaveLength(0);
 });
 it("does not silently overwrite a concurrent destination selection",async()=>{
  const first=await token(),second=await token();await complete(first,"first");const selected=(await bundle()).videos.find(item=>item.platform==="youtube")!.video!.id;
  await complete(second,"late");expect((await bundle()).videos.find(item=>item.platform==="youtube")!.video!.id).toBe(selected);
  expect((await artifacts()).filter(item=>item.kind==="video_rendition"&&!item.approved)).toHaveLength(1);
 });
 it("does not activate a callback for a newly changed source",async()=>{
  const payload=await token();await state.db.insert(schema.artifacts).values({projectId:project,kind:"direct_upload_brief",revision:2,approved:true,payload:{title:"Changed episode",description:"A newly reviewed source which the old callback must not alter",language:"English"}});
  await complete(payload);expect((await artifacts()).find(item=>item.kind==="video_rendition")?.approved).toBe(false);
 });
 it("invalidates release approval and rejects a stale review before accepting the exact new mapping",async()=>{
  expect(await approve()).toMatchObject({ok:true});let found=await artifacts();expect(hasReleaseApproval(publishingBundle(found)!,found)).toBe(true);
  await complete(await token());found=await artifacts();const current=publishingBundle(found)!;
  expect(hasReleaseApproval(current,found)).toBe(false);expect(await approve(0)).toMatchObject({ok:false});
  const selected=current.videos.find(item=>item.platform==="youtube")!.video!;
  expect(await claimReviewedPublication(project,"youtube",current.plan.packages.find(item=>item.platform==="youtube")!,selected.id)).toMatchObject({claimed:false,done:false});
  expect(await state.db.select().from(schema.publications)).toHaveLength(0);
  expect(await approve(current.renditionRevision)).toMatchObject({ok:true});found=await artifacts();expect(hasReleaseApproval(publishingBundle(found)!,found)).toBe(true);
 });
 it("serializes delivery claims against callbacks and preserves an uncertain destination's exact cut",async()=>{
  await complete(await token());expect(await approve(1)).toMatchObject({ok:true});
  const pending=await token(["youtube"],1),current=await bundle(),selected=current.videos.find(item=>item.platform==="youtube")!.video!;
  expect(await claimReviewedPublication(project,"youtube",current.plan.packages.find(item=>item.platform==="youtube")!,selected.id)).toMatchObject({claimed:true});
  await state.db.update(schema.publications).set({status:"needs_review"}).where(eq(schema.publications.projectId,project));
  await complete(pending,"late-after-claim");expect((await bundle()).videos.find(item=>item.platform==="youtube")!.video!.id).toBe(selected.id);
  expect(await useBaseVideoAction({projectId:project,sourceId,baseVideoId:baseId,expectedRevision:1,platforms:["youtube"]})).toMatchObject({ok:false});
  expect(await claimReviewedPublication(project,"youtube",current.plan.packages.find(item=>item.platform==="youtube")!,selected.id)).toMatchObject({claimed:false,done:false});
  expect(await state.db.select().from(schema.publications)).toHaveLength(1);expect(state.external).not.toHaveBeenCalled();
 });
 it.each(["queued","scheduled","uploading","processing","published","uploaded_private","uploaded_unlisted","needs_review"])("freezes uploads after %s, including a callback which started beforehand",async status=>{
  const pending=await token();await state.db.insert(schema.publications).values({projectId:project,platform:"instagram",status,package:(await bundle()).plan.packages.find(item=>item.platform==="instagram")!});
  const response=await upload(request({phase:"token",pathname:`final/${project}/replacement.mp4`,clientPayload:{projectId:project}}));expect(response.status).toBe(400);
  await complete(pending);const current=await bundle();expect(current.renditionRevision).toBe(0);expect(current.videos.every(item=>item.video?.id===baseId)).toBe(true);
 });
 it("freezes a queued schedule job even before a publication row is observed",async()=>{
  await state.db.insert(schema.jobs).values({projectId:project,type:"scheduled_publish",status:"pending",idempotencyKey:"queued-work",input:{}});
  expect((await upload(request({phase:"token",pathname:`final/${project}/replacement.mp4`,clientPayload:{projectId:project}}))).status).toBe(400);
 });
 it("restores selected platforms to the base without deleting either video and requires renewed release review",async()=>{
  await complete(await token(["youtube","instagram"]));expect(await approve(1)).toMatchObject({ok:true});
  expect(await useBaseVideoAction({projectId:project,sourceId,baseVideoId:baseId,expectedRevision:1,platforms:["youtube"]})).toMatchObject({ok:true});
  const found=await artifacts(),current=publishingBundle(found)!;
  expect(current.videos.find(item=>item.platform==="youtube")?.video?.id).toBe(baseId);expect(current.videos.find(item=>item.platform==="instagram")?.variant).toBe(true);
  expect(found.filter(item=>item.kind==="video_rendition")).toHaveLength(2);expect(hasReleaseApproval(current,found)).toBe(false);
  state.user={id:"rendition-other"};expect(await useBaseVideoAction({projectId:project,sourceId,baseVideoId:baseId,expectedRevision:2,platforms:["instagram"]})).toMatchObject({ok:false});
 });
 it("never authorizes a foreign-project media path even in a malformed stored rendition",async()=>{
  await state.db.insert(schema.artifacts).values({projectId:project,kind:"video_rendition",revision:1,approved:true,payload:{sourceArtifactId:sourceId,baseVideoArtifactId:baseId,platforms:["youtube"],mode:"file",label:"Foreign path",pathname:`rendition/${randomUUID()}/private.mp4`}});
  expect(await loadOwnedPublishContext("rendition-owner",project,"youtube")).toBeNull();expect(await loadOwnedPublishContext("rendition-other",project,"facebook")).toBeNull();expect(state.external).not.toHaveBeenCalled();
 });
});
