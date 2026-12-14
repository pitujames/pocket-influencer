import {beforeEach,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({reads:[] as any[][],writes:[] as any[],user:{id:"user"} as {id:string}|null}));
vi.mock("server-only",()=>({}));vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/integrations/release-context",()=>({releaseFingerprint:()=>"fingerprint"}));
vi.mock("@/domain/publishing-source",()=>({publishingBundle:()=>({reviewed:true,source:{id:"00000000-0000-4000-8000-000000000002"},video:{id:"00000000-0000-4000-8000-000000000003"},copyId:null,plan:{packages:[]}})}));
vi.mock("@/db/client",()=>{
 const db:any={select:()=>{const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,orderBy:()=>q,limit:()=>q,for:()=>q,then:(resolve:any)=>Promise.resolve(state.reads.shift()??[]).then(resolve)};return q;},insert:()=>({values:(value:any)=>{state.writes.push(value);const q:any={returning:async()=>[{id:"00000000-0000-4000-8000-000000000004"}],onConflictDoNothing:async()=>undefined,then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),update:()=>({set:(value:any)=>({where:async()=>{state.writes.push(value);}})})};db.transaction=async(fn:any)=>fn(db);return {db,databaseConfigured:true};
});
import {approveReleaseAction,markManualStoryAction} from "@/app/actions/release";
const input={projectId:"00000000-0000-4000-8000-000000000001",sourceId:"00000000-0000-4000-8000-000000000002",videoId:"00000000-0000-4000-8000-000000000003",copyId:null,expectedReleaseId:null,destinations:[{platform:"instagram",story:{mode:"off",headline:"Test episode",message:"New episode is live",brand:"Test channel",linkSticker:false},requestedLinks:false}]};
beforeEach(()=>{state.reads=[];state.writes=[];state.user={id:"user"};});
it("rejects unauthenticated and cross-user approvals without writes",async()=>{
 state.user=null;expect((await approveReleaseAction(input)).ok).toBe(false);expect(state.writes).toEqual([]);
 state.user={id:"other"};state.reads=[[]];expect((await approveReleaseAction(input)).ok).toBe(false);expect(state.writes).toEqual([]);
});
it("rejects stale copy references and concurrent release revisions",async()=>{
 state.reads=[[{id:input.projectId}],[]];expect((await approveReleaseAction({...input,videoId:"00000000-0000-4000-8000-000000000099"})).ok).toBe(false);
 state.reads=[[{id:input.projectId}],[{id:"newer",kind:"release_approval",revision:1}],[]];expect((await approveReleaseAction(input)).ok).toBe(false);expect(state.writes).toEqual([]);
});
it("does not approve an asset rendered for different text",async()=>{
 state.reads=[[{id:input.projectId}],[{kind:"story_asset",approved:true,payload:{pathname:`story/${input.projectId}/asset.jpg`,sourceId:input.sourceId,videoId:input.videoId,copyId:null,platform:"instagram",headline:"Different headline",message:"New episode is live",brand:"Test channel"}}],[]];
 const value={...input,destinations:[{...input.destinations[0],story:{...input.destinations[0].story,mode:"manual",assetPathname:`story/${input.projectId}/asset.jpg`}}]};
 expect((await approveReleaseAction(value)).ok).toBe(false);expect(state.writes).toEqual([]);
});
it("stores an approval without sending or queueing a Story when explicitly off",async()=>{
 state.reads=[[{id:input.projectId}],[],[]];expect((await approveReleaseAction(input)).ok).toBe(true);
 expect(state.writes.some(write=>write.kind==="release_approval"&&write.payload.fingerprint==="fingerprint")).toBe(true);
 expect(state.writes.some(write=>write.type==="release_story")).toBe(false);
 expect(state.writes.some(write=>write.type==="release_dm_policy"&&write.status==="disabled")).toBe(true);
});
it("keeps creator-reported manual completion separate from provider confirmation",async()=>{
 state.reads=[[{id:input.projectId}],[{id:input.projectId,output:{}}]];
 expect((await markManualStoryAction({projectId:input.projectId,jobId:input.projectId})).ok).toBe(true);
 expect(state.writes[0].output.creatorReportedCompleteAt).toBeTruthy();expect(state.writes[0].status).toBeUndefined();
});
