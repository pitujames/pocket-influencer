import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import {betterAuth} from "better-auth";
import {drizzleAdapter} from "better-auth/adapters/drizzle";
import * as schema from "@/db/schema";
import {testDNA,testPlan} from "./fixtures/crew-plan";
import type {HandleUploadOptions} from "@vercel/blob/client";

// No production environment, user, database, OAuth grant or paid service is used.
// Only framework request headers and external providers are replaced. Ownership,
// migrations, SQL transactions, signed cookies and session expiry are real.
const state=vi.hoisted(()=>({
  db:null as unknown as PgliteDatabase<typeof schema>,
  getSession:null as unknown as (input:{headers:Headers})=>Promise<unknown>,
  cookie:"",
  uploadOptions:null as HandleUploadOptions|null,
  google:vi.fn(async():Promise<{accessToken:string;scope:string}|null>=>null),
  external:vi.fn(async(..._args:unknown[]):Promise<unknown>=>{throw new Error("External services are forbidden in local acceptance tests.");}),
}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("next/headers",()=>({headers:async()=>new Headers({cookie:state.cookie})}));
vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));
vi.mock("@/auth",()=>({auth:{api:{getSession:(input:{headers:Headers})=>state.getSession(input)}}}));
vi.mock("@/integrations/google",()=>({googleConnection:state.google}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:state.external,temporaryMediaUrl:state.external,privateMedia:state.external}));
vi.mock("@/integrations/engagement",()=>({fetchRemoteComments:state.external,fetchRemoteMetrics:state.external,postRemoteReply:state.external}));
vi.mock("@/ai/model",()=>({createUserModel:state.external}));
vi.mock("@vercel/blob",()=>({get:state.external}));
vi.mock("@vercel/blob/client",()=>({handleUpload:async(options:HandleUploadOptions)=>{state.uploadOptions=options;return{type:"blob.upload-completed",response:"ok"};}}));

import {currentUser} from "@/lib/current-user";
import {loadPlanWorkspace} from "@/data/plan";
import {loadPublishWorkspace} from "@/data/publish";
import {loadInsights,loadPublishedInsightProjects} from "@/data/insights";
import {loadRelease} from "@/data/release";
import {savePlanRevision} from "@/data/plan-revisions";
import {claimReviewedPublication} from "@/integrations/publish-claim";
import {saveReplyDraftAction,postReplyAction,syncEngagementAction,syncAnalyticsAction,checkYouTubeVisibilityAction} from "@/app/actions/insights";
import {savePublishCopyAction,generatePublishCopyAction,createDirectUploadAction} from "@/app/actions/direct-publish";
import {approveReleaseAction,markManualStoryAction} from "@/app/actions/release";
import {generatePlanAction,approvePlanAction} from "@/app/actions/plan";
import {GET as getVideo} from "@/app/api/final-video/route";
import {GET as getStory} from "@/app/api/story-asset/route";
import {withGenerationLease,GENERATION_LEASE_MS} from "@/data/generation-lease";
import {alignCrewAction} from "@/app/actions/crew";
import {refreshRadarAction} from "@/app/actions/radar";
import {shapeOwnIdeaAction} from "@/app/actions/idea-lab";
import {POST as videoUpload} from "@/app/api/video-upload/route";
import {POST as coverUpload} from "@/app/api/pinterest-cover-upload/route";
import {loadCrewMemory} from "@/crew/memory";
import {POST as youtubePublish} from "@/app/api/publish/youtube/route";
import {runCreatorAutomation} from "@/automation/runner";
import {schedulerAvailable} from "@/automation/status";
import {loadReadiness} from "@/data/readiness";
import {checkInstagramReleaseSetupAction} from "@/app/actions/readiness";
import {GET as getAutomationHealth} from "@/app/api/automation/health/route";

let pg:PGlite;
let owner:{id:string;cookie:string},stranger:{id:string;cookie:string};
let channelId:string,projectId:string,planId:string,videoId:string,commentId:string;
const originalKey=process.env.ENCRYPTION_KEY;
const ownedHeaders=()=>new Headers({cookie:owner.cookie});
const destination=(mode:"off"|"manual"="off")=>({platform:"instagram" as const,story:{mode,headline:"New video is live",message:"Watch the full local test episode",brand:"Local test",linkSticker:false,...(mode==="manual"?{assetPathname:`story/${projectId}/cover.jpg`}:{})},requestedLinks:false});
const releaseInput=()=>({projectId,sourceId:planId,videoId,copyId:null,expectedReleaseId:null,destinations:[destination()]});
async function uploadHooks(route:typeof videoUpload=videoUpload){
  await route(new Request("http://localhost/api/local-upload",{method:"POST",headers:{"content-type":"application/json"},body:"{}"}));
  return state.uploadOptions!;
}
function completedUpload(pathname=`final/${projectId}/local-upload.mp4`,sourceArtifactId=planId,contentType="video/mp4"){
  return{tokenPayload:JSON.stringify({projectId,sourceArtifactId}),blob:{pathname,contentType,url:`https://blob.invalid/${pathname}`,downloadUrl:`https://blob.invalid/${pathname}?download=1`}} as Parameters<NonNullable<HandleUploadOptions["onUploadCompleted"]>>[0];
}

beforeAll(async()=>{
  process.env.ENCRYPTION_KEY=Buffer.alloc(32,17).toString("base64");
  vi.stubGlobal("fetch",state.external);
  pg=new PGlite();
  for(const migration of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"]){
    await pg.exec(await readFile(new URL(`../drizzle/${migration}`,import.meta.url),"utf8"));
  }
  state.db=drizzle(pg,{schema});
  // Password sign-up exists ONLY in this isolated test instance. Production
  // src/auth.ts remains Google-only and its settings are not modified.
  const auth=betterAuth({
    database:drizzleAdapter(state.db,{provider:"pg",schema:{user:schema.users,session:schema.sessions,account:schema.accounts,verification:schema.verifications}}),
    baseURL:"http://localhost:43119",secret:"local-acceptance-only-not-a-production-secret-0001",
    emailAndPassword:{enabled:true},telemetry:{enabled:false},
  });
  state.getSession=input=>auth.api.getSession(input);
  async function signUp(label:string){
    const response=await auth.api.signUpEmail({body:{name:`Local ${label}`,email:`${label}@creatorcrew.test`,password:"Synthetic-test-password-only-091!"},asResponse:true});
    expect(response.status).toBe(200);
    const cookie=response.headers.getSetCookie().map(value=>value.split(";")[0]).join("; ");
    expect(cookie).not.toBe("");
    const session=await auth.api.getSession({headers:new Headers({cookie})});
    expect(session?.user.email).toBe(`${label}@creatorcrew.test`);
    return{id:session!.user.id,cookie};
  }
  owner=await signUp("owner");stranger=await signUp("stranger");
},30_000);

beforeEach(async()=>{
  state.cookie=owner.cookie;state.external.mockReset();state.google.mockReset();
  await state.db.delete(schema.channels);
  await state.db.delete(schema.jobs);
  await state.db.delete(schema.aiConnections);
  const [channel]=await state.db.insert(schema.channels).values({userId:owner.id,name:testDNA.channelName,dna:testDNA}).returning();channelId=channel.id;
  const [project]=await state.db.insert(schema.projects).values({channelId,title:"Local acceptance episode",originalIdea:"A fictional food game for local testing only.",stage:"publish",nextAction:"Review release"}).returning();projectId=project.id;
  planId=randomUUID();videoId=randomUUID();
  await state.db.insert(schema.artifacts).values([
    {id:planId,projectId,kind:"master_plan",revision:1,approved:true,payload:{...testPlan,packages:testPlan.packages.map(item=>({...item,sourceArtifactId:planId}))}},
    {id:videoId,projectId,kind:"final_video",revision:1,approved:true,payload:{sourceArtifactId:planId,pathname:`final/${projectId}/local.mp4`}},
  ]);
  const [publication]=await state.db.insert(schema.publications).values({projectId,platform:"instagram",status:"published",externalPostId:"local-only",package:{...testPlan.packages[1],sourceArtifactId:planId}}).returning();
  const [comment]=await state.db.insert(schema.comments).values({publicationId:publication.id,externalCommentId:"synthetic-comment",authorName:"Fictional viewer",body:"How does the game work?"}).returning();commentId=comment.id;
});

afterAll(async()=>{
  await pg?.close();vi.unstubAllGlobals();
  if(originalKey===undefined)delete process.env.ENCRYPTION_KEY;else process.env.ENCRYPTION_KEY=originalKey;
});

describe("real local database and cookie/session boundaries",()=>{
  it("checks Instagram identity and this app's subscription using only bounded GETs",async()=>{
    vi.stubEnv("INSTAGRAM_APP_ID","synthetic-app");
    try{
      state.external.mockResolvedValueOnce({externalAccountId:"synthetic-owner",accessToken:"synthetic-only-token",scopes:["instagram_business_content_publish","instagram_business_manage_messages"]})
        .mockResolvedValueOnce(new Response(JSON.stringify({id:"synthetic-owner",account_type:"BUSINESS"})))
        .mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"synthetic-app",subscribed_fields:["messages"]}]})));
      const result=await checkInstagramReleaseSetupAction();expect(result).toMatchObject({ok:true,result:{identityMatches:true,businessAccount:true,messagesSubscription:"confirmed"}});
      const requests=state.external.mock.calls.filter(call=>typeof call[0]==="string"&&call[0].startsWith("https://"));expect(requests).toHaveLength(2);
      for(const [url,options] of requests){expect(url).not.toMatch(/synthetic-only-token|access_token/);expect(options).not.toHaveProperty("method");}
      expect(JSON.stringify(result)).not.toMatch(/synthetic-only-token|synthetic-owner|synthetic-app/);
      const saved=await loadReadiness();expect(saved).toMatchObject({available:true,preflight:{businessAccount:true}});
      const calls=state.external.mock.calls.length;expect(await checkInstagramReleaseSetupAction()).toMatchObject({ok:false});expect(state.external).toHaveBeenCalledTimes(calls);
      state.cookie=stranger.cookie;expect(await checkInstagramReleaseSetupAction()).toMatchObject({ok:false});expect(await loadReadiness()).toMatchObject({available:true,preflight:null});
    }finally{vi.unstubAllEnvs();}
  });
  it("does not confuse another app's subscription with this app or disclose a provider error",async()=>{
    vi.stubEnv("INSTAGRAM_APP_ID","synthetic-app");
    try{
      state.external.mockResolvedValueOnce({externalAccountId:"synthetic-owner",accessToken:"synthetic-only-token",scopes:["instagram_business_manage_messages"]})
        .mockResolvedValueOnce(new Response(JSON.stringify({id:"synthetic-owner",account_type:"MEDIA_CREATOR"})))
        .mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"different-app",subscribed_fields:["messages"]}]})));
      expect(await checkInstagramReleaseSetupAction()).toMatchObject({ok:true,result:{businessAccount:false,messagesSubscription:"not_found"}});
      await state.db.delete(schema.jobs);
      state.external.mockResolvedValueOnce({externalAccountId:"synthetic-owner",accessToken:"synthetic-only-token",scopes:[]}).mockRejectedValueOnce(new Error("synthetic-hidden-key https://private.invalid/error"));
      const result=await checkInstagramReleaseSetupAction();expect(result.ok).toBe(false);expect(JSON.stringify(result)).not.toMatch(/synthetic-hidden-key|private.invalid/);
      expect(await loadReadiness()).toMatchObject({available:true,preflight:null});
    }finally{vi.unstubAllEnvs();}
  });
  it("requires a real completed idle worker run, not a received tick, for scheduling health",async()=>{
    vi.stubEnv("CREATOR_AUTOMATION_SECRET","local-test-only-automation-secret-long-enough");
    try{
      await state.db.insert(schema.jobs).values({type:"automation_heartbeat",status:"connected",idempotencyKey:"creator-automation-heartbeat",input:{acceptedAt:new Date().toISOString()}});
      expect(await schedulerAvailable()).toBe(false);
      expect(await runCreatorAutomation()).toBe(true);
      expect(await schedulerAvailable()).toBe(true);
      const [heartbeat]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"automation_heartbeat"));
      expect(heartbeat.output).toMatchObject({succeeded:true,completedAt:expect.any(String)});
      expect(state.external).not.toHaveBeenCalled();
    }finally{vi.unstubAllEnvs();}
  });
  it("quarantines interrupted sends without losing remote receipts or resending",async()=>{
    const old=new Date(Date.now()-11*60_000);
    await state.db.update(schema.publications).set({status:"uploading",externalPostId:"retained-remote-id",updatedAt:old});
    await state.db.insert(schema.jobs).values({projectId,type:"post_reply",status:"sending",idempotencyKey:"interrupted-local-reply",input:{},output:{containerId:"retained-container"},updatedAt:old});
    expect(await runCreatorAutomation()).toBe(true);
    const [post]=await state.db.select().from(schema.publications);expect(post).toMatchObject({status:"needs_review",externalPostId:"retained-remote-id"});
    const [job]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.idempotencyKey,"interrupted-local-reply"));expect(job).toMatchObject({status:"needs_review",output:{containerId:"retained-container"}});
    expect(state.external).not.toHaveBeenCalled();
  });
  it("reads readiness using stored owned evidence only, without credentials or providers",async()=>{
    await state.db.insert(schema.jobs).values({projectId,type:"post_reply",status:"needs_review",idempotencyKey:"owned-review",input:{senderId:"must-not-return"},output:{accessToken:"must-not-return"}});
    const result=await loadReadiness();expect(result).toMatchObject({available:true,attention:[{status:"needs_review",count:1}]});
    expect(JSON.stringify(result)).not.toMatch(/must-not-return|encrypted|accessToken/);
    state.cookie=stranger.cookie;expect(await loadReadiness()).toMatchObject({available:true,attention:[],analytics:[]});
    state.cookie="";expect(await loadReadiness()).toBeNull();expect(state.external).not.toHaveBeenCalled();
  });
  it("exposes old failed main posts and stalled attempts without a worker run or a resend",async()=>{
    const old=new Date(Date.now()-48*60*60_000);
    await state.db.update(schema.publications).set({status:"uploading",updatedAt:old});
    await state.db.insert(schema.jobs).values([
      {projectId,type:"publish_attempt",status:"failed",idempotencyKey:"old-main-attempt",input:{accessToken:"never-return"},updatedAt:old},
      {projectId,type:"publish_attempt",status:"running",idempotencyKey:"stalled-main-attempt",input:{},updatedAt:old},
      {projectId,type:"post_reply",status:"sending",idempotencyKey:"current-send",input:{},updatedAt:new Date()},
    ]);
    expect(await loadReadiness()).toMatchObject({available:true,attention:expect.arrayContaining([{status:"failed",count:1},{status:"running",count:1}]),postAttention:[{status:"uploading",count:1}]});
    vi.stubEnv("CREATOR_AUTOMATION_SECRET","local-test-only-automation-secret-long-enough");
    try{
      const response=await getAutomationHealth(new Request("http://localhost/api/automation/health",{headers:{Authorization:"Bearer local-test-only-automation-secret-long-enough"}}));
      expect(response.status).toBe(503);const report=await response.json();
      expect(report).toMatchObject({unresolvedCount:2,unresolvedPublicationCount:1,alerts:expect.arrayContaining(["POST_REVIEW_REQUIRED","DELIVERY_REVIEW_REQUIRED"])});
      expect(JSON.stringify(report)).not.toMatch(/never-return|accessToken|Local acceptance episode/);
    }finally{vi.unstubAllEnvs();}
    state.cookie=stranger.cookie;expect(await loadReadiness()).toMatchObject({available:true,attention:[],postAttention:[]});
    expect((await state.db.select().from(schema.publications))[0].status).toBe("uploading");
    expect((await state.db.select().from(schema.jobs).where(eq(schema.jobs.idempotencyKey,"stalled-main-attempt")))[0].status).toBe("running");
    expect(state.external).not.toHaveBeenCalled();
  });
  it("keeps ordinary in-flight sends out of failure counts until the ten-minute review threshold",async()=>{
    await state.db.update(schema.publications).set({status:"uploading",updatedAt:new Date()});
    await state.db.insert(schema.jobs).values({projectId,type:"publish_attempt",status:"running",idempotencyKey:"current-main-attempt",input:{},updatedAt:new Date()});
    expect(await loadReadiness()).toMatchObject({available:true,attention:[],postAttention:[]});
    await state.db.update(schema.publications).set({status:"failed",updatedAt:new Date(Date.now()-48*60*60_000)});
    expect(await loadReadiness()).toMatchObject({available:true,postAttention:[{status:"failed",count:1}]});
    expect(state.external).not.toHaveBeenCalled();
  });
  it("identifies two signed-in users from their actual signed session cookies",async()=>{
    expect((await currentUser())?.id).toBe(owner.id);
    state.cookie=stranger.cookie;expect((await currentUser())?.id).toBe(stranger.id);
    state.cookie="";expect(await currentUser()).toBeNull();
    // Always change the character; a fixed replacement occasionally matched the
    // random original and accidentally tested a valid cookie instead.
    state.cookie=owner.cookie.replace(/session_token=(.)/,(_match,first:string)=>`session_token=${first==="X"?"Y":"X"}`);expect(state.cookie).not.toBe(owner.cookie);expect(await currentUser()).toBeNull();
  });
  it("reads owned stages and never leaks them to another real session",async()=>{
    expect((await loadPlanWorkspace(projectId))?.artifactId).toBe(planId);
    expect((await loadPublishWorkspace(projectId))?.videoId).toBe(videoId);
    expect((await loadInsights(projectId))?.comments).toHaveLength(1);
    expect((await loadPublishedInsightProjects()).map(item=>item.id)).toEqual([projectId]);
    expect(await loadRelease(projectId)).not.toBeNull();
    state.cookie=stranger.cookie;
    for(const load of [loadPlanWorkspace,loadPublishWorkspace,loadInsights,loadRelease])expect(await load(projectId)).toBeNull();
    expect(await loadPublishedInsightProjects()).toEqual([]);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("blocks cross-user writes and provider calls before they can run",async()=>{
    state.cookie=stranger.cookie;
    const packages=testPlan.packages.map(item=>({...item,sourceArtifactId:planId}));
    const results=await Promise.all([
      saveReplyDraftAction({commentId,message:"Not allowed"}),postReplyAction({commentId,message:"Not allowed"}),
      syncEngagementAction({projectId}),syncAnalyticsAction({projectId}),
      generatePlanAction({projectId}),generatePublishCopyAction({projectId}),
      approvePlanAction({projectId,artifactId:planId}),
      savePublishCopyAction({projectId,sourceArtifactId:planId,videoArtifactId:videoId,copyId:null,packages}),
      approveReleaseAction(releaseInput()),
      markManualStoryAction({projectId,jobId:randomUUID()}),
    ]);
    expect(results.every(result=>!result.ok)).toBe(true);
    expect((await state.db.select().from(schema.comments))[0].replyDraft).toBeNull();
    expect(await state.db.select().from(schema.jobs)).toEqual([]);
    expect(await state.db.select().from(schema.artifacts)).toHaveLength(2);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("persists a draft through a fresh session read without sending it publicly",async()=>{
    expect((await saveReplyDraftAction({commentId,message:"  Local draft only  "})).ok).toBe(true);
    state.cookie=stranger.cookie;expect(await loadInsights(projectId)).toBeNull();
    state.cookie=owner.cookie;const saved=(await loadInsights(projectId))!.comments[0];
    expect(saved.replyDraft).toBe("Local draft only");expect(saved.replied).toBe(false);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("does not overwrite a comment that has already received a confirmed reply",async()=>{
    await state.db.update(schema.comments).set({replied:true,replyDraft:"Confirmed reply"}).where(eq(schema.comments.id,commentId));
    expect((await saveReplyDraftAction({commentId,message:"Replacement"})).ok).toBe(false);
    expect((await state.db.select().from(schema.comments))[0].replyDraft).toBe("Confirmed reply");
    expect(state.external).not.toHaveBeenCalled();
  });
  it("rejects private video and Story reads from another signed-in user",async()=>{
    state.cookie=stranger.cookie;
    expect((await getVideo(new Request(`http://localhost/api/final-video?project=${projectId}`))).status).toBe(404);
    expect((await getStory(new Request(`http://localhost/api/story-asset?project=${projectId}&path=story/${projectId}/cover.jpg`))).status).toBe(404);
    state.cookie="";expect((await getVideo(new Request(`http://localhost/api/final-video?project=${projectId}`))).status).toBe(401);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("returns a safe recoverable Story download error without exposing a storage failure",async()=>{
    const pathname=`story/${projectId}/cover.jpg`;
    await state.db.insert(schema.artifacts).values({projectId,kind:"story_asset",revision:1,approved:true,payload:{pathname}});
    state.external.mockRejectedValueOnce(new Error("Storage failed: access_token=synthetic-hidden-value https://private.invalid/file?token=hidden"));
    const response=await getStory(new Request(`http://localhost/api/story-asset?project=${projectId}&path=${pathname}`));
    expect(response.status).toBe(502);const message=await response.text();
    expect(message).toContain("temporarily unavailable");expect(message).not.toMatch(/synthetic-hidden-value|private.invalid|access_token/);
    expect((await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"story_asset")))[0].approved).toBe(true);
  });
  it("streams an owned byte range privately, never redirecting to the signed media URL",async()=>{
    state.external.mockResolvedValueOnce("https://media.invalid/signed-test" as never);
    state.external.mockResolvedValueOnce(new Response("ab",{status:206,headers:{"content-type":"video/mp4","content-range":"bytes 0-1/4"}}) as never);
    const response=await getVideo(new Request(`http://localhost/api/final-video?project=${projectId}`,{headers:{range:"bytes=0-1"}}));
    expect(response.status).toBe(206);expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("private, no-store");expect(await response.text()).toBe("ab");
    expect(state.external.mock.calls[1][1]).toMatchObject({headers:{Range:"bytes=0-1"}});
  });
  it("rejects malformed multi-ranges before any media request",async()=>{
    expect((await getVideo(new Request(`http://localhost/api/final-video?project=${projectId}`,{headers:{range:"bytes=0-1,3-4"}}))).status).toBe(416);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("saves one exact release and rejects a stale approval from another tab",async()=>{
    const input=releaseInput();
    expect((await approveReleaseAction(input)).ok).toBe(true);
    const release=await loadRelease(projectId);expect(release?.ready).toBe(true);
    expect((await approveReleaseAction(input)).ok).toBe(false);
    expect(await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"release_approval"))).toHaveLength(1);
    expect(await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"release_dm_policy"))).toHaveLength(1);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("rejects an unselected destination before claiming an upload, even with approved copy",async()=>{
    expect((await approveReleaseAction(releaseInput())).ok).toBe(true);
    const packageItem=testPlan.packages.find(item=>item.platform==="youtube")!;
    const result=await claimReviewedPublication(projectId,"youtube",{...packageItem,sourceArtifactId:planId},videoId);
    expect(result).toMatchObject({claimed:false,done:false});
    expect("error" in result&&result.error).toContain("destination");
    expect(state.external).not.toHaveBeenCalled();
    expect((await state.db.select().from(schema.publications)).some(item=>item.platform==="youtube"&&item.status==="uploading")).toBe(false);
  });
  it("requires the exact Story asset and separates manual completion from provider confirmation",async()=>{
    const input={...releaseInput(),destinations:[destination("manual")]};
    expect((await approveReleaseAction(input)).ok).toBe(false);
    await state.db.insert(schema.artifacts).values({projectId,kind:"story_asset",revision:1,approved:true,payload:{sourceId:planId,videoId,copyId:null,platform:"instagram",pathname:`story/${projectId}/cover.jpg`,...input.destinations[0].story}});
    expect((await approveReleaseAction(input)).ok).toBe(true);
    const [delivery]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"release_story"));
    expect(delivery.status).toBe("queued");
    expect((await markManualStoryAction({projectId,jobId:delivery.id})).ok).toBe(false);
    await state.db.update(schema.jobs).set({status:"manual_action_required"}).where(eq(schema.jobs.id,delivery.id));
    expect((await markManualStoryAction({projectId,jobId:delivery.id})).ok).toBe(true);
    const [saved]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.id,delivery.id));
    expect(saved.status).toBe("manual_action_required");
    expect(saved.output?.creatorReportedCompleteAt).toEqual(expect.any(String));
    expect(state.external).not.toHaveBeenCalled();
  });
  it("rejects publishing-copy changes once a real SQL publication is already public",async()=>{
    expect((await savePublishCopyAction({projectId,sourceArtifactId:planId,videoArtifactId:videoId,copyId:null,packages:testPlan.packages.map(item=>({...item,sourceArtifactId:planId}))})).ok).toBe(false);
    expect(await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"publish_copy"))).toHaveLength(0);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("allows only one new plan revision from the same observed project revision",async()=>{
    await state.db.delete(schema.publications);
    const input={projectId,expectedRevision:1,plan:testPlan,nextAction:"Review local draft"};
    const first=await savePlanRevision({...input,artifactId:randomUUID()});
    const stale=await savePlanRevision({...input,artifactId:randomUUID()});
    expect(first.ok).toBe(true);expect(stale.ok).toBe(false);
    const plans=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"master_plan"));
    expect(plans).toHaveLength(2);expect(plans.every(item=>!item.approved)).toBe(true);
    expect((await state.db.select().from(schema.projects))[0].revision).toBe(2);
  });
  it("rolls back revision and approval changes if saving the artifact fails",async()=>{
    await state.db.delete(schema.publications);
    await expect(savePlanRevision({projectId,expectedRevision:1,artifactId:videoId,plan:testPlan,nextAction:"Must roll back"})).rejects.toThrow();
    expect((await state.db.select().from(schema.projects))[0].revision).toBe(1);
    expect((await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.id,planId)))[0].approved).toBe(true);
    expect(await state.db.select().from(schema.artifacts)).toHaveLength(2);
  });
  it("creates a direct-upload project once for a repeated request, without AI",async()=>{
    const input={requestId:randomUUID(),title:"Local direct upload",description:"A fictional finished video, used only inside local database tests."};
    const first=await createDirectUploadAction(input),second=await createDirectUploadAction(input);
    expect(first.ok).toBe(true);expect(second).toEqual(first);
    expect(await state.db.select().from(schema.projects)).toHaveLength(2);
    expect(await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"direct_upload_created"))).toHaveLength(1);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("isolates the same direct-upload request identifier by user",async()=>{
    await state.db.insert(schema.channels).values({userId:stranger.id,name:"Other fictional channel",dna:testDNA});
    const input={requestId:randomUUID(),title:"Local request",description:"Synthetic description for two separate creators, never published."};
    const first=await createDirectUploadAction(input);state.cookie=stranger.cookie;
    const second=await createDirectUploadAction(input);
    expect(first.ok&&second.ok&&first.projectId!==second.projectId).toBe(true);
    expect(await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"direct_upload_created"))).toHaveLength(2);
  });
  it("blocks overlapping generation across tasks with one unique SQL claim",async()=>{
    const input={userId:owner.id,scope:`project:${projectId}`,task:"plan",projectId,expectedRevision:1};
    let release!:()=>void,ready!:()=>void;
    const started=new Promise<void>(resolve=>{ready=resolve;});
    const first=withGenerationLease(input,async()=>{ready();await new Promise<void>(resolve=>{release=resolve;});return{ok:true as const};});
    await started;
    const duplicate=vi.fn(async()=>({ok:true as const}));
    expect((await withGenerationLease({...input,task:"crew"},duplicate)).ok).toBe(false);
    expect(duplicate).not.toHaveBeenCalled();release();expect((await first).ok).toBe(true);
    const [job]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"ai_generation"));
    expect(job.status).toBe("completed");expect(job.attempts).toBe(1);
    expect(JSON.stringify(job.input)).not.toContain(testPlan.promise);
  });
  it("releases a failed generation for an explicit retry, without an automatic retry",async()=>{
    const input={userId:owner.id,scope:`project:${projectId}`,task:"plan",projectId,expectedRevision:1};
    const work=vi.fn(async()=>{throw new Error("Synthetic provider failure");});
    await expect(withGenerationLease(input,work)).rejects.toThrow("Synthetic provider failure");expect(work).toHaveBeenCalledTimes(1);
    const [failed]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"ai_generation"));expect(failed.status).toBe("failed");
    expect((await withGenerationLease(input,async()=>({ok:true as const}))).ok).toBe(true);
    expect((await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"ai_generation")))[0].attempts).toBe(2);
  });
  it("fences a late old completion after an expired claim has been reclaimed",async()=>{
    const input={userId:owner.id,scope:`project:${projectId}`,task:"plan",projectId};
    let endOld!:()=>void,endNew!:()=>void,oldReady!:()=>void,newReady!:()=>void;
    const oldStarted=new Promise<void>(resolve=>{oldReady=resolve;}),newStarted=new Promise<void>(resolve=>{newReady=resolve;});
    const old=withGenerationLease(input,async()=>{oldReady();await new Promise<void>(resolve=>{endOld=resolve;});return{ok:true as const};});await oldStarted;
    await state.db.update(schema.jobs).set({updatedAt:new Date(Date.now()-GENERATION_LEASE_MS-1000)}).where(eq(schema.jobs.type,"ai_generation"));
    const newer=withGenerationLease(input,async()=>{newReady();await new Promise<void>(resolve=>{endNew=resolve;});return{ok:true as const};});await newStarted;
    endOld();await old;
    expect((await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"ai_generation")))[0].status).toBe("processing");
    endNew();await newer;
    expect((await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"ai_generation")))[0].status).toBe("completed");
  });
  it("rejects stale project versions and foreign owners inside the claim before work",async()=>{
    const work=vi.fn(async()=>({ok:true as const}));
    expect((await withGenerationLease({userId:owner.id,scope:`project:${projectId}`,task:"plan",projectId,expectedRevision:0},work)).ok).toBe(false);
    expect((await withGenerationLease({userId:stranger.id,scope:`project:${projectId}`,task:"plan",projectId,expectedRevision:1},work)).ok).toBe(false);
    expect(work).not.toHaveBeenCalled();
  });
  it("blocks real Plan, team and copy actions while another project generation is active",async()=>{
    await state.db.insert(schema.aiConnections).values({userId:owner.id,provider:"google",model:"synthetic",encryptedKey:"must-never-be-decrypted",keyHint:"test",primary:true,status:"connected"});
    let end!:()=>void,ready!:()=>void;const started=new Promise<void>(resolve=>{ready=resolve;});
    const pending=withGenerationLease({userId:owner.id,scope:`project:${projectId}`,task:"plan",projectId},async()=>{ready();await new Promise<void>(resolve=>{end=resolve;});return{ok:true as const};});await started;
    try{
      for(const action of [()=>generatePlanAction({projectId}),()=>alignCrewAction({projectId,artifactId:planId}),()=>generatePublishCopyAction({projectId})]){
        const result=await action();expect(result).toMatchObject({ok:false,error:expect.stringContaining("already working")});
      }
      expect(state.external).not.toHaveBeenCalled();
    }finally{end();await pending;}
    await state.db.delete(schema.aiConnections);
  });
  it("shares a channel guard between Radar and Idea Lab before research or model use",async()=>{
    await state.db.insert(schema.aiConnections).values({userId:owner.id,provider:"google",model:"synthetic",encryptedKey:"must-never-be-decrypted",keyHint:"test",primary:true,status:"connected"});
    let end!:()=>void,ready!:()=>void;const started=new Promise<void>(resolve=>{ready=resolve;});
    const pending=withGenerationLease({userId:owner.id,scope:`channel:${channelId}`,task:"radar"},async()=>{ready();await new Promise<void>(resolve=>{end=resolve;});return{ok:true as const};});await started;
    try{
      expect(await refreshRadarAction()).toMatchObject({ok:false,error:expect.stringContaining("already working")});
      expect(await shapeOwnIdeaAction({idea:"A fictional cafe game with two friends"})).toMatchObject({ok:false,error:expect.stringContaining("already working")});
      expect(state.external).not.toHaveBeenCalled();
    }finally{end();await pending;}
    await state.db.delete(schema.aiConnections);
  });
  it("checks real ownership before issuing video or cover upload permission",async()=>{
    state.cookie=stranger.cookie;
    for(const route of [videoUpload,coverUpload]){
      const hooks=await uploadHooks(route);
      await expect(hooks.onBeforeGenerateToken(`final/${projectId}/local.mp4`,JSON.stringify({projectId}),false)).rejects.toThrow();
    }
    expect(state.external).not.toHaveBeenCalled();
  });
  it("accepts an owned upload callback once and links it to the exact approved plan",async()=>{
    await state.db.delete(schema.publications);const hooks=await uploadHooks();
    const token=await hooks.onBeforeGenerateToken(`final/${projectId}/local-upload.mp4`,JSON.stringify({projectId}),false);
    expect(JSON.parse(token.tokenPayload!)).toMatchObject({projectId,sourceArtifactId:planId});
    await hooks.onUploadCompleted!(completedUpload());await hooks.onUploadCompleted!(completedUpload());
    const videos=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"final_video"));
    expect(videos).toHaveLength(2);expect(videos.find(item=>item.revision===2)).toMatchObject({approved:true,payload:{sourceArtifactId:planId}});
    expect(await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"video_upload_completed"))).toHaveLength(1);
    expect((await loadPublishWorkspace(projectId))?.videoId).not.toBe(videoId);
    expect(state.external).not.toHaveBeenCalled();
  });
  it("keeps a stale upload unapproved after the plan changes during upload",async()=>{
    await state.db.delete(schema.publications);const hooks=await uploadHooks();
    await hooks.onBeforeGenerateToken(`final/${projectId}/local.mp4`,JSON.stringify({projectId}),false);
    const nextId=randomUUID();await savePlanRevision({projectId,expectedRevision:1,artifactId:nextId,plan:testPlan,nextAction:"Review changed story"});
    await hooks.onUploadCompleted!(completedUpload());
    const videos=await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"final_video"));
    expect(videos.find(item=>item.revision===2)?.approved).toBe(false);
    expect((await state.db.select().from(schema.projects))[0].stage).toBe("plan");
    expect((await loadPublishWorkspace(projectId))?.videoId).toBeUndefined();
  });
  it("does not approve a replacement upload after delivery has already started",async()=>{
    const hooks=await uploadHooks();
    await expect(hooks.onBeforeGenerateToken(`final/${projectId}/replacement.mp4`,JSON.stringify({projectId}),false)).rejects.toThrow("Video versions are locked");
    await hooks.onUploadCompleted!(completedUpload());
    expect((await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"final_video"))).find(item=>item.revision===2)?.approved).toBe(false);
    expect((await loadPublishWorkspace(projectId))?.videoId).toBe(videoId);
  });
  it("rejects mismatched callback paths and media types before storing artifacts",async()=>{
    const hooks=await uploadHooks();
    await expect(hooks.onUploadCompleted!(completedUpload("final/another-project/file.mp4"))).rejects.toThrow("video path");
    await expect(hooks.onUploadCompleted!(completedUpload(undefined,undefined,"text/html"))).rejects.toThrow("file type");
    const cover=await uploadHooks(coverUpload);
    await expect(cover.onUploadCompleted!(completedUpload(`pinterest-cover/${projectId}/file.html`,undefined,"text/html"))).rejects.toThrow("file type");
    expect(await state.db.select().from(schema.artifacts)).toHaveLength(2);expect(await state.db.select().from(schema.jobs)).toHaveLength(0);
  });
  it("deduplicates imported comments, preserves creator drafts, and carries measured learning into crew memory without AI",async()=>{
    await saveReplyDraftAction({commentId,message:"Keep my reviewed draft"});
    for(let run=0;run<2;run++){
      state.external.mockResolvedValueOnce({accessToken:"synthetic-only",externalAccountId:"synthetic-account"});
      state.external.mockResolvedValueOnce([{id:"synthetic-comment",authorName:"Fictional viewer",body:"Updated real-world shape, fictional data"},{id:"second-synthetic",authorName:"Another fictional viewer",body:"Nice game"}]);
      expect((await syncEngagementAction({projectId})).ok).toBe(true);
    }
    expect(await state.db.select().from(schema.comments)).toHaveLength(2);
    expect((await state.db.select().from(schema.comments).where(eq(schema.comments.id,commentId)))[0].replyDraft).toBe("Keep my reviewed draft");
    state.external.mockResolvedValueOnce({accessToken:"synthetic-only",externalAccountId:"synthetic-account"});
    state.external.mockResolvedValueOnce({views:120,saves:7,shares:3});
    expect((await syncAnalyticsAction({projectId})).ok).toBe(true);
    const insights=(await loadInsights(projectId))!;
    expect(insights.project.stage).toBe("learn");expect(insights.snapshots).toHaveLength(1);
    expect(insights.snapshots[0].metrics).toEqual({views:120,saves:7,shares:3});
    expect(insights.snapshots[0].metrics.watchTimeSeconds).toBeUndefined();
    expect(insights.learning?.adviceSource).toBe("snapshot_only");
    expect(insights.learning?.evidence[0].metrics).toEqual({views:120,saves:7,shares:3});
    const memory=await loadCrewMemory(owner.id,channelId);expect(memory).toHaveLength(1);
    expect(memory[0].evidence[0].metrics).toEqual({views:120,saves:7,shares:3});
    expect(await loadCrewMemory(stranger.id,channelId)).toHaveLength(0);
  });
  it("does not invalidate an approved plan after publishing starts during a generation",async()=>{
    const before=(await state.db.select().from(schema.projects))[0];
    const result=await savePlanRevision({projectId,expectedRevision:before.revision,artifactId:randomUUID(),plan:testPlan,nextAction:"Must not replace release"});
    expect(result).toMatchObject({ok:false,error:expect.stringContaining("Delivery has started")});
    expect((await state.db.select().from(schema.projects))[0]).toEqual(before);
    expect((await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.id,planId)))[0].approved).toBe(true);
    expect(await state.db.select().from(schema.artifacts)).toHaveLength(2);
  });
  it("does not send a published project backwards to Edit when its approved plan is approved again",async()=>{
    expect((await approvePlanAction({projectId,artifactId:planId})).ok).toBe(true);
    expect((await state.db.select().from(schema.projects))[0].stage).toBe("publish");
    expect((await state.db.select().from(schema.projects))[0].revision).toBe(1);
  });
  it.each([
    [{privacyStatus:"private",uploadStatus:"processed"},"uploaded_private"],
    [{privacyStatus:"unlisted",uploadStatus:"processed"},"uploaded_unlisted"],
    [{privacyStatus:"public",uploadStatus:"uploaded"},"processing"],
    [{privacyStatus:"public",uploadStatus:"processed"},"published"],
    [undefined,"needs_review"],
  ] as const)("persists YouTube's actual visibility %j as %s, independent of the requested Public setting",async(status,expected)=>{
    state.google.mockResolvedValue({accessToken:"synthetic-only",scope:"https://www.googleapis.com/auth/youtube.upload"});
    state.external.mockResolvedValueOnce({statusCode:200,blob:{size:4,contentType:"video/mp4"},stream:new Response("test").body});
    state.external.mockResolvedValueOnce(new Response(null,{status:200,headers:{location:"https://upload.invalid/local-session"}}));
    state.external.mockResolvedValueOnce(Response.json({id:"synthetic-youtube-id",status}));
    const request=()=>new Request("http://localhost/api/publish/youtube",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({projectId,privacy:"public"})});
    const response=await youtubePublish(request());expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ok:true,status:expected});
    const [post]=await state.db.select().from(schema.publications).where(eq(schema.publications.platform,"youtube"));
    expect(post.status).toBe(expected);expect(Boolean(post.publishedAt)).toBe(expected==="published");
    expect(post.externalPostId).toBe("synthetic-youtube-id");
    const count=state.external.mock.calls.length;await youtubePublish(request());
    expect(state.external).toHaveBeenCalledTimes(count);
    expect(await state.db.select().from(schema.publications).where(eq(schema.publications.platform,"youtube"))).toHaveLength(1);
  });
  it("promotes a private upload only after a fresh processed/public check, without another upload or AI request",async()=>{
    const [post]=await state.db.insert(schema.publications).values({projectId,platform:"youtube",status:"uploaded_private",externalPostId:"synthetic-video",package:testPlan.packages[0]}).returning();
    state.google.mockResolvedValue({accessToken:"synthetic-only",scope:"https://www.googleapis.com/auth/youtube.upload"});
    state.external.mockResolvedValueOnce(Response.json({items:[{status:{privacyStatus:"public",uploadStatus:"uploaded"}}]}));
    expect((await checkYouTubeVisibilityAction({projectId})).ok).toBe(true);
    expect((await state.db.select().from(schema.publications).where(eq(schema.publications.id,post.id)))[0].status).toBe("processing");
    state.external.mockResolvedValueOnce(Response.json({items:[{status:{privacyStatus:"public",uploadStatus:"processed"},snippet:{publishedAt:"2026-10-20T10:00:00Z"}}]}));
    expect((await checkYouTubeVisibilityAction({projectId})).ok).toBe(true);
    expect((await state.db.select().from(schema.publications).where(eq(schema.publications.id,post.id)))[0]).toMatchObject({status:"published",publishedAt:new Date("2026-10-20T10:00:00Z")});
    expect(state.external).toHaveBeenCalledTimes(2);
    expect(state.external.mock.calls.every(call=>String(call[0]).startsWith("https://www.googleapis.com/youtube/v3/videos"))).toBe(true);
  });
  it("reports a failed visibility check without pretending it confirmed the saved upload",async()=>{
    await state.db.insert(schema.publications).values({projectId,platform:"youtube",status:"uploaded_private",externalPostId:"synthetic-video",package:testPlan.packages[0]});
    state.google.mockResolvedValue({accessToken:"synthetic-only",scope:"https://www.googleapis.com/auth/youtube.upload"});
    state.external.mockRejectedValueOnce(new Error("Network unavailable"));
    expect(await checkYouTubeVisibilityAction({projectId})).toMatchObject({ok:false,error:expect.stringContaining("could not be verified")});
    expect((await state.db.select().from(schema.publications).where(eq(schema.publications.platform,"youtube")))[0].status).toBe("uploaded_private");
  });
  it("corrects an old Published badge if the current YouTube response proves it is private",async()=>{
    const [post]=await state.db.insert(schema.publications).values({projectId,platform:"youtube",status:"published",externalPostId:"synthetic-video",publishedAt:new Date(),package:testPlan.packages[0]}).returning();
    state.google.mockResolvedValue({accessToken:"synthetic-only",scope:"https://www.googleapis.com/auth/youtube.upload"});
    state.external.mockResolvedValueOnce(Response.json({items:[{status:{privacyStatus:"private",uploadStatus:"processed"}}]}));
    expect(await checkYouTubeVisibilityAction({projectId})).toMatchObject({ok:true,message:expect.stringContaining("Uploaded privately")});
    expect((await state.db.select().from(schema.publications).where(eq(schema.publications.id,post.id)))[0]).toMatchObject({status:"uploaded_private",publishedAt:null});
  });
  it("rejects an expired server-side session even with an otherwise valid signed cookie",async()=>{
    const session=await state.getSession({headers:ownedHeaders()}) as {session:{id:string}};
    await state.db.update(schema.sessions).set({expiresAt:new Date(Date.now()-60_000)}).where(eq(schema.sessions.id,session.session.id));
    expect(await currentUser()).toBeNull();expect(await loadPlanWorkspace(projectId)).toBeNull();
    expect((await saveReplyDraftAction({commentId,message:"Expired session"})).ok).toBe(false);
    await state.db.update(schema.sessions).set({expiresAt:new Date(Date.now()+86_400_000)}).where(eq(schema.sessions.id,session.session.id));
  });
});
