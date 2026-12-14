import {beforeEach,describe,expect,it,vi} from "vitest";
const state=vi.hoisted(()=>({user:{id:"owner"} as {id:string}|null,healthy:true,reads:[] as any[][],writes:[] as any[],duplicate:false}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/automation/status",()=>({schedulerAvailable:async()=>state.healthy}));
vi.mock("@/db/client",()=>{const db={
 select:()=>{const result=()=>state.reads.shift()??[];const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,orderBy:()=>q,limit:async()=>result(),for:async()=>result(),then:(resolve:any)=>Promise.resolve(result()).then(resolve)};return q;},
 insert:()=>({values:(value:any)=>{state.writes.push(value);const q:any={onConflictDoNothing:()=>q,onConflictDoUpdate:()=>q,returning:async()=>state.duplicate?[]:[{id:"queued"}],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),
 update:()=>({set:(value:any)=>({where:async()=>state.writes.push(value)})}),
 transaction:async(fn:any):Promise<any>=>fn(db),
};return {db,databaseConfigured:true};});
import {queueReplyDeliveryTestAction} from "@/app/actions/reply-tests";
import {saveVideoReplyContextAction} from "@/app/actions/video-replies";
import {publishingBundle} from "@/domain/publishing-source";
const projectId="11111111-1111-4111-8111-111111111111",sourceId="22222222-2222-4222-8222-222222222222",videoId="33333333-3333-4333-8333-333333333333";
const brief={id:sourceId,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"Reviewed video",description:"A real finished video about a public cafe.",language:"Hinglish"}};
const video={id:videoId,kind:"final_video",revision:1,approved:true,payload:{sourceArtifactId:sourceId,pathname:"final/video.mp4"}};
const packages=publishingBundle([brief,video])!.plan.packages;
const copy={id:projectId,kind:"publish_copy",revision:1,approved:true,payload:{sourceArtifactId:sourceId,videoArtifactId:videoId,packages}};
const testInput={projectId,platform:"facebook",confirmed:true};
const venueInput={projectId,enabled:true,confirmed:true,venueName:"Example public cafe",mapsUrl:"https://maps.app.goo.gl/example"};
beforeEach(()=>{state.user={id:"owner"};state.healthy=true;state.reads=[];state.writes=[];state.duplicate=false;});
describe("owned public reply-test requests",()=>{
 it("rejects missing authentication and missing public-test confirmation",async()=>{
  state.user=null;expect((await queueReplyDeliveryTestAction(testInput)).ok).toBe(false);state.user={id:"owner"};expect((await queueReplyDeliveryTestAction({...testInput,confirmed:false})).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("rejects an unhealthy scheduler before creating a job",async()=>{state.healthy=false;expect((await queueReplyDeliveryTestAction(testInput)).ok).toBe(false);expect(state.writes).toEqual([]);});
 it("rejects a project the user does not own",async()=>{expect((await queueReplyDeliveryTestAction(testInput)).ok).toBe(false);expect(state.writes).toEqual([]);});
 it("binds the test to the real server-side post ID, not an input-supplied substitute",async()=>{
  state.reads=[[{id:projectId}],[],[{id:"policy"}],[{externalId:"actual-published-post"}]];
  expect((await queueReplyDeliveryTestAction({...testInput,postId:"attacker-substitute"})).ok).toBe(true);
  expect(state.writes[0]).toMatchObject({type:"auto_reply_test",input:{userId:"owner",postId:"actual-published-post"},idempotencyKey:`reply-test:${projectId}:facebook`});
 });
 it("does not create a second job on a duplicate request",async()=>{
  state.duplicate=true;state.reads=[[{id:projectId}],[],[{id:"policy"}],[{externalId:"actual-published-post"}]];
  expect(await queueReplyDeliveryTestAction(testInput)).toMatchObject({ok:true,message:expect.stringContaining("already exists")});
 });
 it("requires an enabled reply policy and a confirmed public destination",async()=>{
  state.reads=[[{id:projectId}],[],[]];expect((await queueReplyDeliveryTestAction(testInput)).ok).toBe(false);
  state.reads=[[{id:projectId}],[],[{id:"policy"}],[]];expect((await queueReplyDeliveryTestAction(testInput)).ok).toBe(false);expect(state.writes).toEqual([]);
 });
});
describe("per-video approved venue mutation",()=>{
 it("rejects unauthenticated, unowned and unconfirmed facts",async()=>{
  state.user=null;expect((await saveVideoReplyContextAction(venueInput)).ok).toBe(false);state.user={id:"owner"};expect((await saveVideoReplyContextAction(venueInput)).ok).toBe(false);expect((await saveVideoReplyContextAction({...venueInput,confirmed:false})).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("rejects venue replies until a finished video and its copy are approved",async()=>{
  state.reads=[[{id:projectId}],[],[brief,video]];expect((await saveVideoReplyContextAction(venueInput)).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("binds facts to the actual approved source and video IDs on the server",async()=>{
  state.reads=[[{id:projectId}],[],[brief,video,copy]];expect((await saveVideoReplyContextAction({...venueInput,sourceId:"wrong",videoArtifactId:"wrong"})).ok).toBe(true);
  expect(state.writes[0]).toMatchObject({type:"video_reply_context",input:{sourceId,videoArtifactId:videoId,confirmed:true,venueName:venueInput.venueName}});
 });
 it("can disable only the owned project's facts without needing a new venue",async()=>{
  state.reads=[[{id:projectId}],[]];expect((await saveVideoReplyContextAction({projectId,enabled:false})).ok).toBe(true);expect(state.writes[0]).toMatchObject({status:"disabled"});
 });
});
