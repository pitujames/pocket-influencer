import {beforeEach,describe,expect,it,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
const state=vi.hoisted(()=>({reads:[] as any[][],writes:[] as any[],filters:[] as any[],selectFilters:[] as any[],leaseInput:null as any,released:true,remote:vi.fn(),post:vi.fn(),generate:vi.fn(),claim:vi.fn(),identity:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/assistant/state",()=>({subscriptionMode:vi.fn(async()=>false)}));
vi.mock("@/data/generation-lease",()=>({withGenerationLease:async(_input:unknown,work:()=>Promise<unknown>)=>work()}));
vi.mock("@/automation/releases",()=>({processReleaseDelivery:vi.fn()}));
vi.mock("@/data/video-replies",()=>({readVideoReplyContext:vi.fn().mockResolvedValue(null)}));
vi.mock("@/automation/reply-tests",()=>({processReplyDeliveryTest:vi.fn()}));
vi.mock("@/db/client",()=>{const db:any={
 select:()=>{const result=()=>state.reads.shift()??[];const q:any={from:()=>q,innerJoin:()=>q,where:(filter:any)=>{state.selectFilters.push(filter);return q;},orderBy:()=>q,limit:async()=>result(),then:(resolve:any,reject:any)=>Promise.resolve(result()).then(resolve,reject)};return q;},
 insert:()=>({values:(value:any)=>{if(["automation_lease","comment_lease"].includes(value.type))state.leaseInput=value.input;const q:any={onConflictDoUpdate:()=>q,returning:async()=>[{id:"lease"}],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),
 update:()=>({set:(value:any)=>({where:(filter:any)=>{state.writes.push(value);state.filters.push(filter);const q:any={returning:async()=>state.released?[{id:"lease"}]:[],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}})}),
};db.transaction=async(fn:any)=>fn(db);return{db};});
vi.mock("@/integrations/existing-reply",()=>({creatorReplyAlreadyExists:vi.fn(async()=>false)}));
vi.mock("ai",()=>({generateObject:state.generate}));
vi.mock("@/ai/model",()=>({createUserModel:()=>({})}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"test-only"}));
vi.mock("@/integrations/engagement",()=>({CommentAccessError:class extends Error{},fetchRemoteComments:state.remote,postRemoteReply:state.post}));
vi.mock("@/integrations/google",()=>({googleConnection:async()=>({accessToken:"test-only",scope:"youtube.force-ssl"})}));
vi.mock("@/integrations/oauth",()=>({resolveIdentity:state.identity}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:async()=>({accessToken:"test-only",externalAccountId:"owner"}),loadOwnedPublishContext:vi.fn(),temporaryMediaUrl:vi.fn()}));
vi.mock("@/integrations/meta-publish",()=>({publishFacebook:vi.fn(),publishInstagram:vi.fn(),publishThreads:vi.fn()}));
vi.mock("@/integrations/reply-claim",()=>({claimReply:state.claim}));
import {runCreatorAutomation,runChannelComments} from "@/automation/runner";
import {subscriptionMode} from "@/assistant/state";
import {readVideoReplyContext} from "@/data/video-replies";
import {processReplyDeliveryTest} from "@/automation/reply-tests";
const id="5ab527ab-bdda-45c2-bdd5-90be45ccffcc";
const enabledAt="2026-10-20T07:00:00Z";
const saved={id,body:"Mast video!",replied:false,replyDraft:null,sentiment:null};
function prepare(platform:string,owner=false,override:Record<string,unknown>={},includeAI=true){
 state.reads=[[],[{job:{id:"policy",input:{enabledAt,includeAI},output:null},project:{id:"project",channelId:"channel",originalIdea:"Actual intro"},userId:"user",dna:{channelName:"TASTE & DARE",languages:["Hinglish"],tone:"Friendly"}}],...(includeAI?[[{provider:"google",encryptedKey:"test-only",model:"test-model"}]]:[]),[],[{id:"post",platform,externalPostId:"remote-post",externalUrl:platform==="instagram"?"https://www.instagram.com/reel/real-post/":null}],...(owner?[]:[[{...saved,...override}],...(includeAI?[[]]:[]),[{status:"enabled"}]])];
 state.remote.mockResolvedValue([{id:"remote-comment",body:"Mast video!",authorName:owner?"creator":"viewer",authorId:owner?"owner":"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);
 state.generate.mockResolvedValue({object:{replies:[{id,category:"simple_appreciation",confidence:0.99,reply:"Shukriya bhai!"}]}});
}
beforeEach(()=>{state.reads=[];state.writes=[];state.filters=[];state.selectFilters=[];state.leaseInput=null;state.released=true;vi.clearAllMocks();vi.mocked(readVideoReplyContext).mockResolvedValue(null);vi.mocked(processReplyDeliveryTest).mockResolvedValue(false);state.claim.mockResolvedValue("reply-job");state.post.mockResolvedValue({id:"provider-reply-id"});state.identity.mockResolvedValue({id:"owner",name:"creator"});vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[{id:"owner"}]}))));});
describe("CreatorCrew background reply path",()=>{
 it("keeps appreciation in review in subscription mode without an API fallback",async()=>{
  prepare("instagram",false,{},false);vi.mocked(subscriptionMode).mockResolvedValueOnce(true);await runCreatorAutomation();
  expect(state.generate).not.toHaveBeenCalled();expect(state.remote).toHaveBeenCalledOnce();expect(state.post).not.toHaveBeenCalled();
  expect(state.writes.some(write=>write.output?.message?.includes("no API/model request"))).toBe(true);
 });
 it("defaults old policies without AI consent to no model calls",async()=>{
  prepare("instagram",false,{},false);delete state.reads[1][0].job.input.includeAI;await runCreatorAutomation();
  expect(state.generate).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();
  expect(state.writes.some(write=>write.output?.message?.includes("not opted in"))).toBe(true);
 });
 it("delivers an approved LOC reply in subscription mode, even with a stale AI opt-in, without reading or using an API model",async()=>{
  prepare("instagram",false,{body:"LOC",sentiment:"risk"},false);state.reads[1][0].job.input.includeAI=true;
  vi.mocked(subscriptionMode).mockResolvedValueOnce(true);
  state.remote.mockResolvedValue([{id:"remote-comment",body:"LOC",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);
  vi.mocked(readVideoReplyContext).mockResolvedValue({sourceId:"bdcc629d-be4c-4354-a0f5-60b97b2682b0",videoArtifactId:"53d26f7e-7215-4c31-845f-83ccde162fb1",venueName:"Approved public cafe",mapsUrl:"https://share.google/TQ13DEf4ftre5GW95",enabled:true,confirmed:true});
  await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toBe("📍 Approved public cafe\nGoogle Maps: https://share.google/TQ13DEf4ftre5GW95");
 });
 it("fences lease release and cannot overwrite a newer worker's heartbeat",async()=>{
  state.released=false;expect(await runCreatorAutomation()).toBe(false);
  expect(state.writes.some(write=>write.status==="connected")).toBe(false);
  const query=new PgDialect().sqlToQuery(state.filters[state.filters.length-1]);
  expect(query.sql).toContain('"jobs"."input"');expect(query.params).toContain(JSON.stringify(state.leaseInput));
 });
 it.each(["youtube","instagram","facebook","threads"])("sends one eligible %s reply through the shared publisher and saves its confirmation ID",async platform=>{
  prepare(platform);await runCreatorAutomation();
  expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][0]).toBe(platform);
  expect(state.writes).toContainEqual(expect.objectContaining({status:"completed",output:expect.objectContaining({replyId:"provider-reply-id",platform})}));
  expect(state.writes.some(write=>write.output?.checks?.[platform]?.confirmed===1)).toBe(true);
 });
 it.each(["youtube","instagram","facebook","threads"])("reports an own-account %s comment as skipped, not absent",async platform=>{
  prepare(platform,true);await runCreatorAutomation();
  expect(state.generate).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();
  expect(state.writes.some(write=>write.output?.message?.includes("1 own-account comment"))).toBe(true);
 });
 it("does not let an imported positive AI draft permanently block background eligibility",async()=>{
  prepare("instagram",false,{replyDraft:"An existing positive draft",sentiment:"positive"});await runCreatorAutomation();expect(state.post).toHaveBeenCalledOnce();
 });
 it("requires a provider reply ID before marking anything replied",async()=>{
  prepare("instagram");state.post.mockResolvedValue({});await runCreatorAutomation();
  expect(state.writes.some(write=>write.replied===true)).toBe(false);
  expect(state.writes.some(write=>write.status==="needs_review")).toBe(true);
  expect(state.writes.some(write=>write.status==="completed")).toBe(false);
 });
 it("respects a creator pausing the policy while AI is deciding",async()=>{
  prepare("youtube");state.reads[state.reads.length-1]=[{status:"disabled"}];await runCreatorAutomation();expect(state.post).not.toHaveBeenCalled();
 });
 it("uses a dedicated tick for the disclosed test rather than exceeding the normal reply batch",async()=>{
  prepare("facebook");vi.mocked(processReplyDeliveryTest).mockResolvedValue(true);await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();
 });
 it("answers a location-only comment from approved facts without requiring AI",async()=>{
  prepare("instagram",false,{body:"location?",sentiment:"risk",replyDraft:"Held until venue confirmed"});
  state.reads[2]=[];
  state.reads.splice(state.reads.length-2,1);
  state.remote.mockResolvedValue([{id:"remote-comment",body:"location?",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);
  vi.mocked(readVideoReplyContext).mockResolvedValue({sourceId:"bdcc629d-be4c-4354-a0f5-60b97b2682b0",videoArtifactId:"53d26f7e-7215-4c31-845f-83ccde162fb1",venueName:"Approved public cafe",mapsUrl:"https://maps.app.goo.gl/example",enabled:true,confirmed:true});
  await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toContain("https://maps.app.goo.gl/example");
 });
 it("does not send a venue link after the creator disables or changes its approval",async()=>{
  prepare("instagram",false,{body:"location?"});state.remote.mockResolvedValue([{id:"remote-comment",body:"location?",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);
  state.reads.splice(state.reads.length-2,1);
  vi.mocked(readVideoReplyContext).mockResolvedValueOnce({sourceId:"bdcc629d-be4c-4354-a0f5-60b97b2682b0",videoArtifactId:"53d26f7e-7215-4c31-845f-83ccde162fb1",venueName:"Approved public cafe",mapsUrl:"https://maps.app.goo.gl/example",enabled:true,confirmed:true}).mockResolvedValue(null);
  await runCreatorAutomation();expect(state.post).not.toHaveBeenCalled();
 });
 it("answers an explicit video-link request without AI, using only that confirmed post",async()=>{
  prepare("instagram",false,{body:"video link?",sentiment:"risk"});state.reads[2]=[];state.reads.splice(state.reads.length-2,1);
  state.remote.mockResolvedValue([{id:"remote-comment",body:"video link?",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);
  await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toContain("https://www.instagram.com/reel/real-post/");
 });
 it("holds repeated stock appreciation instead of sending the same reply again",async()=>{
  prepare("instagram");state.reads[state.reads.length-2]=[{output:{replyText:"Shukriya bhai!"}}];
  await runCreatorAutomation();expect(state.post).not.toHaveBeenCalled();expect(state.writes.some(write=>write.sentiment==="risk")).toBe(true);
 });
});

it("sends an explicitly opted-in simple thank-you in subscription mode with zero model calls",async()=>{prepare("instagram",false,{},false);state.reads[1][0].job.input.includeSimpleThanks=true;state.reads.splice(state.reads.length-1,0,[]);vi.mocked(subscriptionMode).mockResolvedValueOnce(true);await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toContain("Shukriya");expect(state.writes).toContainEqual(expect.objectContaining({status:"completed",output:expect.objectContaining({replyId:"provider-reply-id"})}));});
it("does not auto-replace a creator's edited draft with a free template",async()=>{prepare("instagram",false,{replyDraft:"My reviewed wording",sentiment:"positive"},false);state.reads[1][0].job.input.includeSimpleThanks=true;state.reads.splice(state.reads.length-1,0,[]);await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();});

it("comments-only mode never drains publishing, Story/DM or reply-test queues",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");try{prepare("instagram",false,{},false);state.reads.shift();state.reads[0][0].job.input.deliveryScope="comments_v1";await runCreatorAutomation();expect(state.post).not.toHaveBeenCalled();expect(processReplyDeliveryTest).not.toHaveBeenCalled();const query=new PgDialect().sqlToQuery(state.filters[state.filters.length-1]);expect(state.writes.some(write=>write.output?.scope==="comments_only")).toBe(true);}finally{vi.unstubAllEnvs();}});
it("the global emergency pause still stops comments-only mode before all work",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");vi.stubEnv("CREATOR_AUTOMATION_PAUSED","true");try{await runCreatorAutomation();expect(state.remote).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();expect(state.writes).toEqual([]);}finally{vi.unstubAllEnvs();}});

it("channel-scoped wakeups filter the exact channel and cannot invoke AI or legacy deliveries",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");vi.stubEnv("CREATOR_AUTOMATION_PAUSED","false");vi.stubEnv("CREATOR_ENABLE_COMMENT_THANKS","false");try{prepare("instagram",false,{},false);state.reads.shift();state.reads[0][0].job.input.includeAI=true;state.reads[0][0].job.input.includeSimpleThanks=true;state.reads[0][0].job.input.deliveryScope="comments_v1";state.reads.splice(state.reads.length-1,0,[]);await runChannelComments("only-this-channel");expect(state.generate).not.toHaveBeenCalled();expect(processReplyDeliveryTest).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.selectFilters.some(filter=>{const query=new PgDialect().sqlToQuery(filter);return query.sql.includes('"channels"."id"')&&query.params.includes("only-this-channel");})).toBe(true);expect(state.writes).toContainEqual(expect.objectContaining({output:expect.objectContaining({channelId:"only-this-channel",scope:"comments_only"})}));}finally{vi.unstubAllEnvs();}});

it("sends only the exact configured keyword link without invoking a model",async()=>{
 prepare("instagram",false,{body:"LINK",sentiment:"risk"},false);const policy=state.reads[1][0].job.input;Object.assign(policy,{rulesVersion:"synthetic-rules",commentSettings:{platforms:["instagram"],replyType:"link",duration:"7",linkUrl:"https://example.com/menu",keywords:["LINK"],includeExisting:false},expiresAt:"2099-01-01T00:00:00Z"});state.reads[state.reads.length-1]=[{status:"enabled",input:{...policy}}];state.remote.mockResolvedValue([{id:"remote-comment",body:"LINK",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);await runCreatorAutomation();expect(state.generate).not.toHaveBeenCalled();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toBe("Yeh raha link: https://example.com/menu");
});
it("does not read provider comments or send after the approved reply period ends",async()=>{prepare("instagram",false,{},false);state.reads[1][0].job.input.expiresAt="2000-01-01T00:00:00Z";await runCreatorAutomation();expect(state.remote).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();expect(state.writes.some(v=>v.status==="expired")).toBe(true);});
it("does not poll a platform the saved comments-only policy did not select",async()=>{prepare("instagram",false,{},false);state.reads[1][0].job.input.commentSettings={platforms:["youtube"],replyType:"thanks",duration:"7",linkUrl:"",keywords:[],includeExisting:false};await runCreatorAutomation();expect(state.remote).not.toHaveBeenCalled();expect(state.post).not.toHaveBeenCalled();});
it("holds a claimed reply when the approved link rules changed before dispatch",async()=>{prepare("instagram",false,{body:"LINK",sentiment:"risk"},false);const policy=state.reads[1][0].job.input;Object.assign(policy,{rulesVersion:"old",commentSettings:{platforms:["instagram"],replyType:"link",duration:"7",linkUrl:"https://example.com/menu",keywords:["LINK"],includeExisting:false}});state.reads[state.reads.length-1]=[{status:"enabled",input:{...policy,rulesVersion:"new"}}];state.remote.mockResolvedValue([{id:"remote-comment",body:"LINK",authorName:"viewer",authorId:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);await runCreatorAutomation();expect(state.post).not.toHaveBeenCalled();expect(state.writes.some(v=>v.status==="failed"&&v.error?.includes("Nothing was delivered"))).toBe(true);});

it("delivers a recognized laughter reaction without AI and keeps a question for review",async()=>{prepare("instagram",false,{body:"😂😂😂"},false);state.reads[1][0].job.input.includeSimpleThanks=true;state.reads.splice(state.reads.length-1,0,[]);state.remote.mockResolvedValue([{id:"remote-comment",body:"😂😂😂",authorName:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")}]);await runCreatorAutomation();expect(state.post).toHaveBeenCalledOnce();expect(state.post.mock.calls[0][4]).toContain("Hahaha");expect(state.generate).not.toHaveBeenCalled();});
it("checks several policies per channel turn while retaining one shared three-send budget",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");vi.stubEnv("CREATOR_AUTOMATION_PAUSED","false");vi.stubEnv("CREATOR_ENABLE_COMMENT_THANKS","false");try{const block=(name:string)=>{const input={enabledAt,includeAI:false,includeSimpleThanks:true,deliveryScope:"comments_v1",rulesVersion:name};return [[{job:{id:name,input,output:null},project:{id:name,channelId:"channel",originalIdea:"Actual video"},userId:"user",dna:{languages:["Hinglish"]}}],[],[{id:name+"-post",platform:"instagram",externalPostId:name}],...[0,1].map(index=>[{...saved,id:name+index,body:index?"😂":"Nice video"}]),[],...[0,1].map(()=>[{status:"enabled",input}])];};const first=block("first"),second=block("second");second.pop();state.reads=[...first,...second];state.remote.mockResolvedValue([{id:"comment-one",body:"Nice video",authorName:"viewer",postedAt:new Date("2026-10-20T08:00:00Z")},{id:"comment-two",body:"😂",authorName:"viewer2",postedAt:new Date("2026-10-20T08:00:00Z")}]);await runChannelComments("channel");expect(state.remote).toHaveBeenCalledTimes(2);expect(state.post).toHaveBeenCalledTimes(3);expect(state.generate).not.toHaveBeenCalled();expect(state.writes).toContainEqual(expect.objectContaining({output:expect.objectContaining({checks:2,replyAttempts:3})}));expect(state.writes.filter(write=>write.replyDraft&&!write.replied)).toHaveLength(3);}finally{vi.unstubAllEnvs();}});
it("targets an immediate check to the owned selected project without bypassing the channel filter",async()=>{vi.stubEnv("CREATOR_AUTOMATION_MODE","comments_only");vi.stubEnv("CREATOR_AUTOMATION_PAUSED","false");vi.stubEnv("CREATOR_ENABLE_COMMENT_THANKS","false");try{state.reads=[[]];await runChannelComments("selected-channel",{projectId:"selected-project",maxMs:100000,checks:1});const queries=state.selectFilters.map(filter=>new PgDialect().sqlToQuery(filter));expect(queries.some(q=>q.params.includes("selected-channel")&&q.params.includes("selected-project"))).toBe(true);expect(state.post).not.toHaveBeenCalled();}finally{vi.unstubAllEnvs();}});
