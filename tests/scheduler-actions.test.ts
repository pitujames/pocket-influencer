import {beforeEach,describe,expect,it,vi} from "vitest";
const state=vi.hoisted(()=>({user:{id:"owner"} as {id:string}|null,healthy:true,context:null as any,reads:[] as any[][],writes:[] as any[],claimed:true}));
vi.mock("server-only",()=>({}));vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/automation/status",()=>({schedulerAvailable:async()=>state.healthy,replySchedulerAvailable:async()=>state.healthy}));
vi.mock("@/assistant/state",()=>({subscriptionMode:vi.fn(async()=>false)}));
vi.mock("@/integrations/publish-context",()=>({loadOwnedPublishContext:async()=>state.context}));
vi.mock("@/db/client",()=>{const db={
 select:()=>{const result=()=>state.reads.shift()??[];const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,limit:async()=>result(),for:async()=>result(),then:(resolve:any)=>Promise.resolve(result()).then(resolve)};return q;},
 insert:()=>({values:(value:any)=>{state.writes.push(value);const q:any={onConflictDoUpdate:()=>q,returning:async()=>state.claimed?[{id:"publication"}]:[],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),
 update:()=>({set:(value:any)=>{const q:any={where:()=>{state.writes.push(value);return q;},returning:async()=>state.claimed?[{id:"publication"}]:[],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),
 transaction:async(fn:any):Promise<any>=>fn(db),
};return {db};});
import {schedulePublicationAction,cancelScheduledPublicationAction,setAutoRepliesAction} from "@/app/actions/automation";
import {subscriptionMode} from "@/assistant/state";
import {publishingBundle} from "@/domain/publishing-source";
const projectId="11111111-1111-4111-8111-111111111111",sourceId="22222222-2222-4222-8222-222222222222",videoId="33333333-3333-4333-8333-333333333333",copyId="44444444-4444-4444-8444-444444444444";
const brief={id:sourceId,kind:"direct_upload_brief",revision:1,approved:true,payload:{title:"Scheduling fixture",description:"A private test fixture. Never delivered to a real service.",language:"Hinglish"}};
const video={id:videoId,kind:"final_video",revision:1,approved:true,payload:{sourceArtifactId:sourceId,pathname:"test/video.mp4"}};
const packages=publishingBundle([brief,video])!.plan.packages;
const copy={id:copyId,kind:"publish_copy",revision:1,approved:true,payload:{sourceArtifactId:sourceId,videoArtifactId:videoId,packages}};
const input=()=>({projectId,platform:"facebook",publishAt:new Date(Date.now()+60*60_000).toISOString()});
beforeEach(()=>{state.user={id:"owner"};state.healthy=true;state.reads=[];state.writes=[];state.claimed=true;state.context={project:{id:projectId},sourceId,videoId,copyId,contentPackage:packages.find(item=>item.platform==="facebook")};});
describe("scheduled publishing without public test posts",()=>{
 it("rejects unauthenticated requests, unsupported destinations and past times",async()=>{
  state.user=null;expect((await schedulePublicationAction(input())).ok).toBe(false);state.user={id:"owner"};expect((await schedulePublicationAction({...input(),platform:"snapchat"})).ok).toBe(false);expect((await schedulePublicationAction({...input(),publishAt:new Date(Date.now()-1000).toISOString()})).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("does not queue when the scheduler heartbeat is unhealthy",async()=>{state.healthy=false;expect((await schedulePublicationAction(input())).ok).toBe(false);expect(state.writes).toEqual([]);});
 it("rejects unapproved/unowned publish context before touching the queue",async()=>{state.context=null;expect((await schedulePublicationAction(input())).ok).toBe(false);expect(state.writes).toEqual([]);});
 it("stores the exact approved source, video and copy binding in the queued job",async()=>{
  state.reads=[[],[brief,video,copy]];expect((await schedulePublicationAction(input())).ok).toBe(true);expect(state.writes).toContainEqual(expect.objectContaining({type:"scheduled_publish",input:{publicationId:"publication",sourceId,videoId,copyId}}));
 });
 it("rejects a video replaced while the schedule form was open",async()=>{
  state.reads=[[],[brief,{...video,id:projectId},copy]];expect((await schedulePublicationAction(input())).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("does not insert a delivery job if the destination is already queued/sending/published",async()=>{
  state.claimed=false;state.reads=[[],[brief,video,copy]];expect((await schedulePublicationAction(input())).ok).toBe(false);expect(state.writes.some(item=>item.type==="scheduled_publish")).toBe(false);
 });
 it("cancels only the matching owned queued job, leaving other jobs intact",async()=>{
  state.reads=[[{id:projectId}],[],[{id:"matching",input:{publicationId:"publication"}},{id:"other",input:{publicationId:"different"}}]];
  expect((await cancelScheduledPublicationAction({projectId,platform:"facebook"})).ok).toBe(true);expect(state.writes.filter(item=>item.status==="cancelled")).toHaveLength(1);
 });
 it("does not cancel a send already claimed by the worker",async()=>{
  state.claimed=false;state.reads=[[{id:projectId}],[]];expect((await cancelScheduledPublicationAction({projectId,platform:"facebook"})).ok).toBe(false);expect(state.writes.some(item=>item.status==="cancelled")).toBe(false);
 });
});
describe("explicit no-model automatic reply policy",()=>{
 it("saves request-only mode by default and never turns on appreciation AI implicitly",async()=>{
  state.reads=[[{id:projectId}]];expect((await setAutoRepliesAction({projectId,enabled:true})).ok).toBe(true);
  expect(state.writes).toContainEqual(expect.objectContaining({type:"auto_reply_policy",input:expect.objectContaining({includeAI:false})}));
 });
 it("blocks API appreciation while subscription mode is active",async()=>{
  state.reads=[[{id:projectId}]];vi.mocked(subscriptionMode).mockResolvedValueOnce(true);
  expect((await setAutoRepliesAction({projectId,enabled:true,includeAI:true})).ok).toBe(false);expect(state.writes).toEqual([]);
 });
 it("cannot enable any replies without owner access or a healthy background worker",async()=>{
  state.reads=[];expect((await setAutoRepliesAction({projectId,enabled:true})).ok).toBe(false);
  state.reads=[[{id:projectId}]];state.healthy=false;expect((await setAutoRepliesAction({projectId,enabled:true})).ok).toBe(false);expect(state.writes).toEqual([]);
 });
});

it("blocks model opt-in in comments-only mode and preserves an explicit no-model template choice",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");try{state.reads=[[{id:projectId}]];expect((await setAutoRepliesAction({projectId,enabled:true,includeAI:true})).ok).toBe(false);expect(state.writes).toEqual([]);state.reads=[[{id:projectId}]];expect((await setAutoRepliesAction({projectId,enabled:true,includeSimpleThanks:true})).ok).toBe(true);expect(state.writes).toContainEqual(expect.objectContaining({input:expect.objectContaining({includeSimpleThanks:true,includeAI:false,deliveryScope:"comments_v1"})}));}finally{vi.unstubAllEnvs();}});

it("keeps comments-only expiry and link rules intact when pausing from the older Engage page",async()=>{const input={commentSettings:{replyType:"link"},expiresAt:"2099-01-01T00:00:00Z",rulesVersion:"approved"};state.reads=[[{id:projectId}],[{id:"policy",input}]];expect((await setAutoRepliesAction({projectId,enabled:false})).ok).toBe(true);expect(state.writes).toContainEqual(expect.objectContaining({status:"disabled"}));expect(state.writes.some(value=>value.input)).toBe(false);state.writes=[];state.reads=[[{id:projectId}],[{id:"policy",input}]];expect((await setAutoRepliesAction({projectId,enabled:true})).ok).toBe(false);expect(state.writes).toEqual([]);});
