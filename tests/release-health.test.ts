import {beforeEach,afterEach,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({reads:[] as any[][],calls:0}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({databaseConfigured:true,db:{select:()=>{state.calls++;const q:any={from:()=>q,where:()=>q,groupBy:()=>q,then:(resolve:any)=>Promise.resolve(state.reads.shift()??[]).then(resolve)};return q;}}}));
import {GET} from "@/app/api/automation/health/route";
const secret="test-only-automation-secret-long-enough";
const request=()=>new Request("https://example.com/api/automation/health",{headers:{Authorization:`Bearer ${secret}`}});
beforeEach(()=>{state.reads=[];state.calls=0;vi.stubEnv("CREATOR_AUTOMATION_SECRET",secret);vi.stubEnv("CREATOR_AUTOMATION_MODE","legacy");});afterEach(()=>vi.unstubAllEnvs());
it("rejects anonymous probes before reading the database",async()=>{expect((await GET(new Request("https://example.com/api/automation/health"))).status).toBe(401);expect(state.calls).toBe(0);});
it("reports stale heartbeat and uncertain deliveries without recipient data",async()=>{
 state.reads=[[{status:"connected",updatedAt:new Date(),output:{completedAt:new Date(Date.now()-20*60_000).toISOString()}}],[],[{type:"release_story",status:"needs_review",count:1}]];
 const result=await GET(request());expect(result.status).toBe(503);expect(await result.json()).toMatchObject({heartbeatFresh:false,needsAttention:true});
});
it("reports a healthy worker without running any delivery",async()=>{
 state.reads=[[{status:"connected",updatedAt:new Date(),output:{completedAt:new Date().toISOString()}}],[{type:"release_story",status:"confirmed",count:1}],[]];
 const result=await GET(request());expect(result.status).toBe(200);expect(result.headers.get("cache-control")).toBe("no-store");expect(await result.json()).toMatchObject({heartbeatFresh:true,needsAttention:false});
});
it("does not mistake a fresh request receipt for a completed run",async()=>{
 state.reads=[[{status:"connected",updatedAt:new Date()}],[],[]];
 const result=await GET(request());expect(result.status).toBe(503);expect(await result.json()).toMatchObject({heartbeatFresh:false,alerts:["WORKER_COMPLETION_STALE"]});
});
it("retains unresolved deliveries outside the recent-activity window",async()=>{
 state.reads=[[{status:"connected",updatedAt:new Date(),output:{completedAt:new Date().toISOString()}}],[],[{type:"post_reply",status:"needs_review",count:2}]];
 const result=await GET(request());expect(result.status).toBe(503);expect(await result.json()).toMatchObject({unresolvedCount:2,alerts:["DELIVERY_REVIEW_REQUIRED"]});
});
it("reports an emergency pause without starting or sending work",async()=>{
 vi.stubEnv("CREATOR_AUTOMATION_PAUSED","true");state.reads=[[{status:"connected",updatedAt:new Date(),output:{completedAt:new Date().toISOString()}}],[],[]];
 const result=await GET(request());expect(result.status).toBe(503);expect(await result.json()).toMatchObject({paused:true,alerts:["AUTOMATION_PAUSED"]});
});
it("does not hide a main-post failure behind a healthy worker",async()=>{
 state.reads=[[{status:"connected",updatedAt:new Date(),output:{completedAt:new Date().toISOString()}}],[],[],[{status:"uploading",count:1}]];
 const result=await GET(request());expect(result.status).toBe(503);expect(await result.json()).toMatchObject({heartbeatFresh:true,unresolvedPublicationCount:1,alerts:["POST_REVIEW_REQUIRED"]});
});
