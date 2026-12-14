import {beforeEach,describe,expect,it,vi} from "vitest";
const state=vi.hoisted(()=>({reads:[] as any[][],writes:[] as any[],send:vi.fn(),claim:vi.fn(),fetch:vi.fn(),returnClaim:true}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>({db:{
 select:()=>{const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,orderBy:()=>q,limit:async()=>state.reads.shift()??[],then:(resolve:any)=>Promise.resolve(state.reads.shift()??[]).then(resolve)};return q;},
 update:()=>({set:(value:any)=>{state.writes.push(value);const q:any={where:()=>q,returning:async()=>state.returnClaim?[{id:"test-job"}]:[],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}}),
 insert:()=>({values:(value:any)=>{state.writes.push(value);return {onConflictDoNothing:async()=>undefined};}}),
}}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:async()=>({externalAccountId:"owner",accessToken:"test-only"}),providerJson:async(response:Response)=>response.json()}));
vi.mock("@/integrations/engagement",()=>({postRemoteReply:state.send}));
vi.mock("@/integrations/reply-claim",()=>({claimReply:state.claim}));
import {processReplyDeliveryTest} from "@/automation/reply-tests";
import {facebookTestReplyConfirmed,REPLY_TEST_COMMENT,REPLY_TEST_MESSAGE} from "@/domain/reply-test";
function prepare(platform:string,jobOverrides:Record<string,unknown>={}){
 state.reads=[[{id:"test-job",projectId:"project",status:"pending",attempts:0,input:{userId:"user",platform,postId:"original-post"},output:null,...jobOverrides}],[{channelId:"channel",postId:"saved-publication"}],[{id:"enabled-policy"}],[],[{id:"stored-comment"}],[{id:"enabled-policy"}]];
 state.send.mockResolvedValueOnce({id:"public-test-comment"}).mockResolvedValueOnce({id:"public-test-reply"});
 const reply={id:"public-test-reply",message:REPLY_TEST_MESSAGE,text:REPLY_TEST_MESSAGE,from:{id:"owner"},username:"ownername",parent:{id:"public-test-comment",message:REPLY_TEST_COMMENT,from:{id:"owner"}}};
 state.fetch.mockResolvedValueOnce(new Response(JSON.stringify({id:"owner",name:"Owner",username:"ownername"}))).mockResolvedValueOnce(new Response(JSON.stringify(platform==="facebook"?reply:{data:[reply]})));
}
beforeEach(()=>{state.reads=[];state.writes=[];state.returnClaim=true;vi.resetAllMocks();state.claim.mockResolvedValue("reply-job");vi.stubGlobal("fetch",state.fetch);});
describe("one-time owner-authorized disclosed background tests",()=>{
 it.each(["facebook","threads"])("sends one disclosed %s comment and child reply, then independently reads back",async platform=>{
  prepare(platform);expect(await processReplyDeliveryTest()).toBe(true);
  expect(state.send.mock.calls.map(call=>[call[0],call[1],call[4]])).toEqual([[platform,"original-post",REPLY_TEST_COMMENT],[platform,"public-test-comment",REPLY_TEST_MESSAGE]]);
  expect(state.writes.some(write=>write.status==="completed"&&write.output?.replyId==="public-test-reply")).toBe(true);
  expect(state.writes.at(-1)).toMatchObject({status:"completed",output:{commentId:"public-test-comment",replyId:"public-test-reply"}});
  expect(state.fetch).toHaveBeenCalledTimes(2);
 });
 it("only reads back an existing receipt on a later tick and never resends",async()=>{
  prepare("threads",{status:"verifying",output:{commentId:"public-test-comment",replyId:"public-test-reply"}});
  state.reads=state.reads.slice(0,2);await processReplyDeliveryTest();
  expect(state.send).not.toHaveBeenCalled();expect(state.claim).not.toHaveBeenCalled();expect(state.writes.at(-1).status).toBe("completed");
 });
 it("does not claim delivery if public read-back does not contain the expected reply",async()=>{
  prepare("facebook");state.fetch.mockReset().mockResolvedValueOnce(new Response(JSON.stringify({id:"owner"}))).mockResolvedValueOnce(new Response(JSON.stringify({data:[]})));
  await processReplyDeliveryTest();expect(state.writes.at(-1).status).toBe("verifying");
 });
 it("does not send when the project/post is not owned by the requesting user",async()=>{
  prepare("facebook");state.reads[1]=[];await processReplyDeliveryTest();expect(state.send).not.toHaveBeenCalled();expect(state.writes.at(-1).status).toBe("failed");
 });
 it("does not send when auto replies were paused",async()=>{
  prepare("threads");state.reads[2]=[];await processReplyDeliveryTest();expect(state.send).not.toHaveBeenCalled();expect(state.writes.at(-1).status).toBe("cancelled");
 });
 it("obeys the daily cap including ambiguous prior deliveries",async()=>{
  prepare("facebook");state.reads[3]=Array.from({length:20},()=>({id:"existing-reply"}));await processReplyDeliveryTest();expect(state.send).not.toHaveBeenCalled();expect(state.writes.at(-1).status).toBe("failed");
 });
 it("does not send again when another worker won the test claim",async()=>{
  prepare("facebook");state.returnClaim=false;await processReplyDeliveryTest();expect(state.send).not.toHaveBeenCalled();
 });
 it("stops after an uncertain parent result and never attempts a child reply",async()=>{
  prepare("threads");state.send.mockReset().mockResolvedValue({});await processReplyDeliveryTest();expect(state.send).toHaveBeenCalledOnce();expect(state.writes.some(write=>write.replied)).toBe(false);expect(state.writes.at(-1).status).toBe("needs_review");
 });
 it("holds an uncertain reply for review instead of marking it delivered",async()=>{
  prepare("facebook");state.send.mockReset().mockResolvedValueOnce({id:"public-test-comment"}).mockResolvedValueOnce({});await processReplyDeliveryTest();expect(state.writes.some(write=>write.replied)).toBe(false);expect(state.writes.at(-1).status).toBe("needs_review");
 });
 it("returns false when there is no test so normal appreciation replies may run",async()=>expect(await processReplyDeliveryTest()).toBe(false));
 it("accepts Facebook's canonical parent alias only with the exact disclosed text and same Page author",()=>{
  const data={id:"259_222",message:REPLY_TEST_MESSAGE,from:{id:"page"},parent:{id:"122_111",message:REPLY_TEST_COMMENT,from:{id:"page"}}};
  expect(facebookTestReplyConfirmed(data,"259_222","259_111","page")).toBe(true);
  expect(facebookTestReplyConfirmed({...data,parent:{...data.parent,message:"different"}},"259_222","259_111","page")).toBe(false);
  expect(facebookTestReplyConfirmed({...data,parent:{...data.parent,id:"122_999"}},"259_222","259_111","page")).toBe(false);
 });
});
