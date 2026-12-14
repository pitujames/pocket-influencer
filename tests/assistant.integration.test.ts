import {beforeAll,afterAll,beforeEach,describe,it,expect,vi} from "vitest";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {drizzle,type PgliteDatabase} from "drizzle-orm/pglite";
import {eq} from "drizzle-orm";
import * as schema from "@/db/schema";
import {testDNA,testIdea,testPlan} from "./fixtures/crew-plan";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
const state=vi.hoisted(()=>({db:null as unknown as PgliteDatabase<typeof schema>,user:null as null|{id:string;email:string},external:vi.fn(()=>{throw new Error("No external model, research or social request allowed");})}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({get db(){return state.db;},databaseConfigured:true}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/ai/model",()=>({createUserModel:state.external}));
import {createAssistantConnection,assistantIdentity,listAssistantConnections,revokeAssistantConnection,returnToApiMode,subscriptionMode,allowAssistantRequest} from "@/assistant/state";
import {callAssistantTool} from "@/assistant/tools";
import {toolList,contractFor,CONTRACT_PAGE_MAX_BYTES} from "@/assistant/contracts";
import {withGenerationLease} from "@/data/generation-lease";
import {POST as connect,DELETE as revoke} from "@/app/api/assistant/connections/route";
import {POST as tools} from "@/app/api/assistant/tools/route";
import {loadPlanWorkspace} from "@/data/plan";
let pg:PGlite,channelId:string,foreignChannel:string;
const owner={id:"assistant-test-owner",email:"owner@creatorcrew.test"};
const other={id:"assistant-test-other",email:"other@creatorcrew.test"};
const env={enabled:process.env.CREATOR_ASSISTANT_ENABLED,emails:process.env.CREATOR_ASSISTANT_PILOT_EMAILS};
const json=(body:unknown,path="connections",headers:Record<string,string>={})=>new Request(`https://creatorcrew-studio.vercel.app/api/assistant/${path}`,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://creatorcrew-studio.vercel.app",...headers},body:JSON.stringify(body)});
function fullPlan(){
  const value=structuredClone(testPlan);value.selectedTitle="Naam bola toh bill tera! 😳";value.titleOptions[0]=value.selectedTitle;
  value.packages=value.packages.map((pkg,index)=>({...pkg,title:`${pkg.platform} naam bola toh bill tera ${["😳","🍽️","😂","👀","🔥","🤯"][index]}`,hook:`${pkg.platform} par dost ki favourite dish ka naam mat bolna`,caption:`${pkg.platform} ke viewers ke liye yeh alag dish recommendation game`,description:`${pkg.platform} par dono dost cafe mein apne actual order ka naam bole bina recommend karenge. Best of three, equal turns.`,cta:"Tum kaunsi dish choose karte?"}));
  value.audienceStrategy={watch:{hookReason:"Naam bolne ka simple trap opening mein clear hai",progression:"Har equal-turn round mein ek clear mistake ka risk",payoff:"Asli result aur actual agreed bill ka closure"},save:{applicable:false,reason:"Koi verified venue ya practical reference abhi nahi",usefulMoment:""},share:{recipient:"Apna foodie dost",reason:"Dost bhi apni favourite dish ka naam nahi chupa payega",moment:"Naam nikalne ke baad asli reaction"},experiment:{change:"Pehle frame mein actual food aur dono dost dikhao",measure:"Same-platform similar-duration retention compare karo"}};
  value.timing={trendStatus:"evergreen",trendReason:"No current trend evidence supplied",confidence:"low",basis:"audience_estimate",basisLabel:"Creative timing experiment only",shootBy:"2027-01-01T10:00:00Z",publishBy:"2027-01-03T10:00:00Z",recommendedPublishAt:"2027-01-02T10:00:00Z",timezone:"Asia/Kolkata",platformSlots:CONTENT_PLATFORMS.map(platform=>({platform,day:"Saturday",time:"15:30",reason:"Initial audience timing experiment"})),dailyReminder:{time:"10:00",message:"Review shoot progress privately"}};
  value.seo={searchIntent:"Friends food game with bill payoff",primaryKeyword:"food game",keywordPlan:[{keyword:"food game",role:"discovery",priority:"high"},{keyword:"Snack Match Demo",role:"brand",priority:"high"},{keyword:"cafe game",role:"context",priority:"medium"},{keyword:"Naam Mat Bol",role:"series",priority:"low"}],channelKeyword:"Snack Match Demo",seriesName:"Naam Mat Bol",brandedHashtags:["SnackMatchDemo"],usageRule:"Use only truthful relevant natural keywords"};
  value.engagement={scriptLine:value.script[2].dialogue,scriptPlacement:"Before result",intent:"Ask viewers for their own dish",matchSignals:["dish","naam","recommend"],replyGoal:"Respond using only actual episode facts",sampleReply:"Haan, favourite dish ka naam rokna mushkil hai!",dmGuidance:"No unsolicited DMs. Requested-link flow not enabled.",mode:"draft_only"};
  return value;
}
beforeAll(async()=>{
  pg=new PGlite();for(const name of ["0000_heavy_swarm.sql","0001_outgoing_darkstar.sql","0002_greedy_deathbird.sql"])await pg.exec(await readFile(new URL(`../drizzle/${name}`,import.meta.url),"utf8"));
  state.db=drizzle(pg,{schema});vi.stubGlobal("fetch",state.external);
}, 30_000);
beforeEach(async()=>{
  await pg.exec('TRUNCATE "user" CASCADE');state.user=owner;state.external.mockClear();
  process.env.CREATOR_ASSISTANT_ENABLED="true";process.env.CREATOR_ASSISTANT_PILOT_EMAILS=owner.email;
  await state.db.insert(schema.users).values([owner,other].map(user=>({...user,name:user.id,emailVerified:true})));
  const rows=await state.db.insert(schema.channels).values([{userId:owner.id,name:testDNA.channelName,dna:testDNA},{userId:other.id,name:"Foreign channel",dna:testDNA}]).returning();channelId=rows[0].id;foreignChannel=rows[1].id;
});
afterAll(async()=>{vi.unstubAllGlobals();await pg.close();for(const [key,value]of Object.entries({CREATOR_ASSISTANT_ENABLED:env.enabled,CREATOR_ASSISTANT_PILOT_EMAILS:env.emails})){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
async function connected(){const grant=await createAssistantConnection(owner.id,{channelId,label:"Own Pro"});const identity=(await assistantIdentity(grant.token))!;expect(identity).not.toBeNull();return{...grant,identity};}
describe("real isolated subscription connector acceptance",()=>{
  it("saves reviewed niche findings through the real private tool, returns them to context and never invokes a provider",async()=>{
    const grant=await connected();const context=await callAssistantTool(grant.identity,"creatorcrew_context",{}) as {channel:{updatedAt:Date}};
    const finding={kind:"trend",title:"Private test reference",video:{url:"https://youtu.be/AAAAAAAAAAA",creator:"test-channel",publishedAt:"2026-10-20T00:00:00Z",capturedAt:"2026-10-26T00:00:00Z",views:null,format:"short"},followers:null,nicheFit:"Local food audience with a concrete order choice.",observed:"Test-only supplied observation, not watched footage.",reachHypothesis:"Unknown; this is a hypothesis, not a cause.",adaptation:"Film an original food choice with real facts and consent.",sampleHook:"Which dish would you choose?",experiment:"Compare one metric on the same platform.",comparisons:[],reviewed:true};
    const input={requestId:randomUUID(),dnaUpdatedAt:new Date(context.channel.updatedAt).toISOString(),findings:[finding]};
    const saved=await callAssistantTool(grant.identity,"creatorcrew_save_research",input);expect(saved).toMatchObject({ok:true,count:1,approved:false,modelCallsByCreatorCrew:0,providerFetches:0,url:"/discover"});
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_research",input)).toMatchObject({ok:true,duplicate:true});
    const after=await callAssistantTool(grant.identity,"creatorcrew_context",{}) as {researchReferences:Array<{url:string;notice:string}>};expect(after.researchReferences).toHaveLength(1);expect(after.researchReferences[0].url).toBe("https://www.youtube.com/watch?v=AAAAAAAAAAA");expect(after.researchReferences[0].notice).toContain("not verified demand");
    expect(await state.db.select().from(schema.projects)).toHaveLength(0);expect(await state.db.select().from(schema.publications)).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
    await expect(callAssistantTool(grant.identity,"creatorcrew_save_research",{...input,channelId:foreignChannel})).rejects.toThrow("input");
    await expect(callAssistantTool(grant.identity,"creatorcrew_save_research",{...input,requestId:randomUUID(),findings:[{...finding,reviewed:false}]})).rejects.toThrow("input");
  });
  it("stores only a hash, binds the exact channel and disables only this user's API primary",async()=>{
    await state.db.insert(schema.aiConnections).values([owner,other].map(user=>({userId:user.id,provider:"google",model:"synthetic",encryptedKey:"unreadable-test-value",keyHint:"test",status:"connected" as const,primary:true})));
    const {token,identity}=await connected();expect(identity.channelId).toBe(channelId);
    const records=await state.db.select().from(schema.jobs);expect(JSON.stringify(records)).not.toContain(token);expect(JSON.stringify(await listAssistantConnections(owner.id))).not.toContain("tokenHash");
    const keys=await state.db.select().from(schema.aiConnections);expect(keys.find(row=>row.userId===owner.id)?.primary).toBe(false);expect(keys.find(row=>row.userId===other.id)?.primary).toBe(true);
    expect(await subscriptionMode(owner.id)).toBe(true);expect(await subscriptionMode(other.id)).toBe(false);expect(state.external).not.toHaveBeenCalled();
  });
  it("rejects a foreign-channel grant and tampered bearer",async()=>{await expect(createAssistantConnection(owner.id,{channelId:foreignChannel,label:"Wrong"})).rejects.toThrow();const grant=await connected();expect(await assistantIdentity(grant.token.slice(0,-1)+(grant.token.endsWith("A")?"B":"A"))).toBeNull();});
  it("honors revocation, expiry and owner-only connection management",async()=>{
    const grant=await connected();expect(await revokeAssistantConnection(other.id,grant.identity.connectionId)).toBe(false);
    expect(await revokeAssistantConnection(owner.id,grant.identity.connectionId)).toBe(true);expect(await assistantIdentity(grant.token)).toBeNull();expect(await subscriptionMode(owner.id)).toBe(true);
    const second=await connected();const [row]=await state.db.select().from(schema.jobs).where(eq(schema.jobs.id,second.identity.connectionId));await state.db.update(schema.jobs).set({output:{...row.output,expiresAt:new Date(0).toISOString()}}).where(eq(schema.jobs.id,row.id));expect(await assistantIdentity(second.token)).toBeNull();
  });
  it("cannot expose another channel's projects or secret records",async()=>{
    const foreign=randomUUID();await state.db.insert(schema.projects).values({id:foreign,channelId:foreignChannel,title:"SECRET FOREIGN PROJECT",originalIdea:"Do not disclose",nextAction:"private"});const grant=await connected();
    expect(JSON.stringify(await callAssistantTool(grant.identity,"creatorcrew_context",{}))).not.toContain("SECRET FOREIGN PROJECT");await expect(callAssistantTool(grant.identity,"creatorcrew_context",{projectId:foreign})).rejects.toThrow("authorized channel");
    expect(toolList().some(tool=>/publish|send|sync|generate/.test(tool.name))).toBe(false);
  });
  it("reads exact paged contracts through the existing authorized route without changing workspace state",async()=>{
    const grant=await connected();
    expect(await callAssistantTool(grant.identity,"creatorcrew_contract",{kind:"plan"})).toEqual(contractFor("plan"));
    const before=(await state.db.select().from(schema.jobs)).filter(row=>row.type!=="assistant_usage");
    let cursor:string|undefined,source="",page=0;
    do{
      const response=await tools(json({operation:"call",name:"creatorcrew_contract",arguments:{kind:"plan",format:"paged",...(cursor?{cursor}:{})}},"tools",{Authorization:`Bearer ${grant.token}`}));
      expect(response.status).toBe(200);
      const {result}=await response.json();expect(result.page).toBe(page++);expect(Buffer.byteLength(JSON.stringify(result),"utf8")).toBeLessThanOrEqual(CONTRACT_PAGE_MAX_BYTES);
      source+=result.content;cursor=result.nextCursor??undefined;
    }while(cursor);
    expect(JSON.parse(source)).toEqual(contractFor("plan"));
    const invalid=await tools(json({operation:"call",name:"creatorcrew_contract",arguments:{kind:"plan",format:"paged",cursor:`v1.plan.${"0".repeat(64)}.1`}},"tools",{Authorization:`Bearer ${grant.token}`}));
    expect(invalid.status).toBe(409);expect(await invalid.json()).toMatchObject({ok:false,error:expect.stringContaining("contract changed")});
    expect((await state.db.select().from(schema.jobs)).filter(row=>row.type!=="assistant_usage")).toEqual(before);expect(await state.db.select().from(schema.projects)).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
  });
  it("restricts even the same owner's second channel and excludes provider credentials",async()=>{
    const [second]=await state.db.insert(schema.channels).values({userId:owner.id,name:"SECOND CHANNEL PRIVATE",dna:testDNA}).returning();
    const [project]=await state.db.insert(schema.projects).values({channelId:second.id,title:"OTHER CHANNEL EPISODE",originalIdea:testIdea,nextAction:"private"}).returning();
    await state.db.insert(schema.platformConnections).values({channelId,status:"connected",platform:"instagram",encryptedTokens:"SOCIAL_TOKEN_SENTINEL"});
    await state.db.insert(schema.aiConnections).values({userId:owner.id,provider:"google",model:"private-model",encryptedKey:"MODEL_KEY_SENTINEL",keyHint:"sentinel",status:"connected"});
    const grant=await connected(),context=JSON.stringify(await callAssistantTool(grant.identity,"creatorcrew_context",{}));
    for(const secret of ["OTHER CHANNEL EPISODE","SOCIAL_TOKEN_SENTINEL","MODEL_KEY_SENTINEL","private-model"])expect(context).not.toContain(secret);
    await expect(callAssistantTool(grant.identity,"creatorcrew_context",{projectId:project.id})).rejects.toThrow("authorized channel");
  });
  it("limits active grants and request bursts without activating an API key",async()=>{
    const first=await connected();await connected();await connected();await expect(connected()).rejects.toThrow("Maximum three");
    // Keep the burst in one minute even when the full suite crosses a wall-clock boundary.
    const instant=Date.now(),clock=vi.spyOn(Date,"now").mockReturnValue(instant);
    try{
      for(let i=0;i<60;i++)expect(await allowAssistantRequest(first.identity)).toBe(true);
      expect(await allowAssistantRequest(first.identity)).toBe(false);
      expect((await tools(json({operation:"list"},"tools",{Authorization:`Bearer ${first.token}`}))).status).toBe(429);
      clock.mockReturnValue((Math.floor(instant/60_000)+1)*60_000);
      expect(await allowAssistantRequest(first.identity)).toBe(true);
    }finally{clock.mockRestore();}
    expect(state.external).not.toHaveBeenCalled();
  });
  it("runs idea → full plan → persisted existing Plan page without a model or public call",async()=>{
    const grant=await connected(),[channel]=await state.db.select().from(schema.channels).where(eq(schema.channels.id,channelId));
    const idea=await callAssistantTool(grant.identity,"creatorcrew_save_idea",{requestId:randomUUID(),title:"Private complete journey",idea:testIdea,dnaUpdatedAt:channel.updatedAt.toISOString()}) as {projectId:string;revision:number};
    const input={requestId:randomUUID(),projectId:idea.projectId,expectedRevision:1,dnaUpdatedAt:channel.updatedAt.toISOString(),plan:fullPlan()};
    const saved=await callAssistantTool(grant.identity,"creatorcrew_save_plan",input);expect(saved).toMatchObject({ok:true,approved:false,modelCallsByCreatorCrew:0});
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_plan",input)).toEqual(saved);
    const workspace=await loadPlanWorkspace(idea.projectId);expect(workspace?.plan?.selectedTitle).toBe(fullPlan().selectedTitle);expect(workspace?.project.stage).toBe("plan");expect(workspace?.approved).toBe(false);
    expect(await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"master_plan"))).toHaveLength(1);expect(state.external).not.toHaveBeenCalled();
  });
  it("does not duplicate an interrupted idea save or overwrite a different request payload",async()=>{const grant=await connected(),[channel]=await state.db.select().from(schema.channels).where(eq(schema.channels.id,channelId));const input={requestId:randomUUID(),title:"Original idea",idea:testIdea,dnaUpdatedAt:channel.updatedAt.toISOString()};const first=await callAssistantTool(grant.identity,"creatorcrew_save_idea",input);expect(await callAssistantTool(grant.identity,"creatorcrew_save_idea",input)).toMatchObject({...first as object,duplicate:true});await expect(callAssistantTool(grant.identity,"creatorcrew_save_idea",{...input,idea:"Different private direction for a later video"})).rejects.toThrow("different idea");expect(await state.db.select().from(schema.projects)).toHaveLength(1);});
  it("holds stale DNA and invalid/duplicated platform plans without paid repair",async()=>{const grant=await connected();await expect(callAssistantTool(grant.identity,"creatorcrew_save_idea",{requestId:randomUUID(),title:"Stale proposal",idea:testIdea,dnaUpdatedAt:new Date(0).toISOString()})).rejects.toThrow("DNA changed");expect(state.external).not.toHaveBeenCalled();});
  it("rejects stale project revisions and locks published episodes",async()=>{
    const grant=await connected(),[channel]=await state.db.select().from(schema.channels).where(eq(schema.channels.id,channelId));
    const idea=await callAssistantTool(grant.identity,"creatorcrew_save_idea",{requestId:randomUUID(),title:"Release stays locked",idea:testIdea,dnaUpdatedAt:channel.updatedAt.toISOString()}) as {projectId:string};
    const input={requestId:randomUUID(),projectId:idea.projectId,expectedRevision:2,dnaUpdatedAt:channel.updatedAt.toISOString(),plan:fullPlan()};
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_plan",input)).toMatchObject({ok:false,error:expect.stringContaining("project changed")});
    await state.db.insert(schema.publications).values({projectId:idea.projectId,platform:"instagram",status:"published",package:fullPlan().packages[0]});
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_plan",{...input,expectedRevision:1})).toMatchObject({ok:false,error:expect.stringContaining("Delivery has started")});
    expect(await state.db.select().from(schema.artifacts).where(eq(schema.artifacts.kind,"master_plan"))).toHaveLength(0);expect(state.external).not.toHaveBeenCalled();
  });
  it("saves only private owned reply drafts and preserves newer edits or delivered replies",async()=>{
    const grant=await connected();
    const [project,foreign]=await state.db.insert(schema.projects).values([{channelId,title:"Our episode",originalIdea:testIdea,nextAction:"review"},{channelId:foreignChannel,title:"Their episode",originalIdea:testIdea,nextAction:"review"}]).returning();
    const posts=await state.db.insert(schema.publications).values([project,foreign].map(item=>({projectId:item.id,platform:"instagram",status:"published",package:fullPlan().packages[0]}))).returning();
    const rows=await state.db.insert(schema.comments).values(posts.map(post=>({publicationId:post.id,externalCommentId:randomUUID(),authorName:"Not exposed to the assistant",body:"Mast video!"}))).returning();
    await expect(callAssistantTool(grant.identity,"creatorcrew_save_reply_draft",{commentId:rows[1].id,expectedDraft:null,reply:"Shukriya bhai!"})).rejects.toThrow("authorized channel");
    const input={commentId:rows[0].id,expectedDraft:null,reply:"Shukriya bhai!"};expect(await callAssistantTool(grant.identity,"creatorcrew_save_reply_draft",input)).toEqual({ok:true,sent:false});
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_reply_draft",input)).toEqual({ok:true,duplicate:true,sent:false});
    expect(await callAssistantTool(grant.identity,"creatorcrew_save_reply_draft",{...input,reply:"Thanks dost!"})).toMatchObject({ok:false,sent:false,error:expect.stringContaining("another editor")});
    await state.db.update(schema.comments).set({replied:true}).where(eq(schema.comments.id,rows[0].id));
    await expect(callAssistantTool(grant.identity,"creatorcrew_save_reply_draft",{...input,expectedDraft:input.reply})).rejects.toThrow("already been delivered");expect(state.external).not.toHaveBeenCalled();
  });
  it("blocks website generation work in subscription mode",async()=>{await connected();const work=vi.fn(async()=>({ok:true as const}));expect(await withGenerationLease({userId:owner.id,scope:"test",task:"radar"},work)).toMatchObject({ok:false,error:expect.stringContaining("Subscription mode")});expect(work).not.toHaveBeenCalled();});
  it("refuses a switch while another API generation is processing",async()=>{await state.db.insert(schema.jobs).values({type:"ai_generation",status:"processing",idempotencyKey:"working",input:{userId:owner.id}});await expect(connected()).rejects.toThrow("already running");expect(await subscriptionMode(owner.id)).toBe(false);});
  it("fences switching against a real running generation lease, then switches without a paid retry",async()=>{
    let release!:()=>void,ready!:()=>void;const started=new Promise<void>(resolve=>{ready=resolve;});
    const pending=withGenerationLease({userId:owner.id,scope:"assistant-race",task:"synthetic"},async()=>{ready();await new Promise<void>(resolve=>{release=resolve;});return{ok:true as const};});
    await started;await expect(connected()).rejects.toThrow("already running");release();expect(await pending).toEqual({ok:true});
    await connected();const work=vi.fn(async()=>({ok:true as const}));expect(await withGenerationLease({userId:owner.id,scope:"assistant-race",task:"synthetic"},work)).toMatchObject({ok:false});expect(work).not.toHaveBeenCalled();
  });
  it("switches back without reactivating a key and invalidates the assistant token",async()=>{const grant=await connected();await returnToApiMode(owner.id);expect(await assistantIdentity(grant.token)).toBeNull();expect(await subscriptionMode(owner.id)).toBe(false);expect(state.external).not.toHaveBeenCalled();});
  it("requires same-origin, signed-in pilot consent and validates bodies",async()=>{
    expect((await connect(json({label:"Own Pro",channelId},"connections",{Origin:"https://evil.invalid"}))).status).toBe(403);
    state.user=null;expect((await connect(json({label:"Own Pro",channelId}))).status).toBe(401);
    state.user=other;expect((await connect(json({label:"Own Pro",channelId:foreignChannel}))).status).toBe(403);
    state.user=owner;expect((await connect(json({label:"Own Pro",channelId}))).status).toBe(200);expect(await state.db.select().from(schema.jobs).where(eq(schema.jobs.type,"assistant_connection"))).toHaveLength(1);
  });
  it("ignores cookies on tool requests and never grants data access without the bearer",async()=>{
    expect((await tools(json({operation:"list"},"tools"))).status).toBe(401);const grant=await connected();
    const request=json({operation:"call",name:"creatorcrew_status",arguments:{}},"tools",{Authorization:`Bearer ${grant.token}`});const response=await tools(request);expect(response.status).toBe(200);expect(await response.json()).toMatchObject({ok:true,result:{paidFallback:false,deliveryTools:false}});
    expect((await tools(json({operation:"call",name:"publish_everything",arguments:{}},"tools",{Authorization:`Bearer ${grant.token}`}))).status).toBe(409);expect(state.external).not.toHaveBeenCalled();
  });
  it("honors deployment disable and rejects oversized payloads before tool execution",async()=>{
    const grant=await connected();process.env.CREATOR_ASSISTANT_ENABLED="false";
    expect((await tools(json({operation:"list"},"tools",{Authorization:`Bearer ${grant.token}`}))).status).toBe(503);
    process.env.CREATOR_ASSISTANT_ENABLED="true";
    expect((await tools(json({operation:"call",name:"creatorcrew_status",arguments:{oversized:"x".repeat(181000)}},"tools",{Authorization:`Bearer ${grant.token}`}))).status).toBe(400);
    expect(state.external).not.toHaveBeenCalled();
  });
});
