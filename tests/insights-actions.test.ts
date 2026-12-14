import {beforeEach,describe,expect,it,vi} from "vitest";
vi.mock("@/data/generation-lease",()=>({withGenerationLease:async(_input:unknown,work:()=>Promise<unknown>)=>work()}));
import {PgDialect} from "drizzle-orm/pg-core";
const state=vi.hoisted(()=>({reads:[] as any[][],writes:[] as any[],events:[] as string[],drafts:vi.fn(),remote:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>({id:"owner"})}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"test-only"}));
vi.mock("@/ai/model",()=>({createUserModel:()=>({})}));
vi.mock("ai",()=>({generateObject:state.drafts}));
vi.mock("@/crew/memory",()=>({loadCrewMemory:async()=>[],memoryPrompt:()=>""}));
vi.mock("@/data/ai-workbench",()=>({loadProjectTeamBrief:async()=>"Creator-selected private reply guidance"}));
vi.mock("@/crew/learning",()=>({coachFromResults:vi.fn()}));
vi.mock("@/integrations/google",()=>({googleConnection:async()=>({accessToken:"test",scope:"youtube.force-ssl"})}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:async()=>({accessToken:"test",externalAccountId:"test"})}));
vi.mock("@/integrations/reply-claim",()=>({claimReply:vi.fn()}));
vi.mock("@/integrations/engagement",()=>({fetchRemoteComments:state.remote,fetchRemoteMetrics:async()=>({views:120}),postRemoteReply:vi.fn()}));
vi.mock("@/db/client",()=>{
  const db={
    select:()=>{const result=()=>state.reads.shift()??[];const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,orderBy:()=>q,limit:async()=>result(),for:async()=>{state.events.push("lock");return result();},then:(resolve:any,reject:any)=>Promise.resolve(result()).then(resolve,reject)};return q;},
    insert:()=>({values:(value:any)=>{state.events.push(`insert:${value.kind??"snapshot"}`);state.writes.push({value});return{onConflictDoUpdate:async()=>undefined};}}),
    update:()=>({set:(value:any)=>({where:async(filter:any)=>{state.writes.push({value,filter});}})}),
    transaction:async(fn:any):Promise<any>=>fn(db),
  };
  return{db,databaseConfigured:true};
});
import {syncEngagementAction,syncAnalyticsAction,saveReplyDraftAction} from "@/app/actions/insights";
const projectId="da193f70-0777-46d9-9919-f7c6da573bc8";
const commentA="de467a08-2da0-4383-b7cf-df1226b754e9",commentB="16102783-3017-41d1-8a9e-018674636714";
const owned={project:{id:projectId,originalIdea:"Test episode"},channelId:"channel",dna:{languages:["Hinglish"]}};
const postA={id:"post-a",platform:"youtube",externalPostId:"video-a",publishedAt:new Date()};
const postB={id:"post-b",platform:"facebook",externalPostId:"video-b"};
beforeEach(()=>{state.reads=[];state.writes=[];state.events=[];vi.clearAllMocks();state.remote.mockResolvedValue([]);});
describe("engagement and learning storage boundaries",()=>{
  it("targets a draft to one owned row even when two platforms have the same external comment ID",async()=>{
    const discussion=[{id:commentA,externalCommentId:"same",publicationId:"post-a",replied:false,body:"Where?"},{id:commentB,externalCommentId:"same",publicationId:"post-b",replied:false,body:"How?"}];
    state.reads=[[owned],[],[postA,postB],[],discussion,[],[],[{provider:"google",encryptedKey:"test",model:"test"}]];
    state.drafts.mockResolvedValue({object:{drafts:[{commentId:commentA,replyDraft:"A reviewed response",priority:20,sentiment:"question"},{commentId:"unowned",replyDraft:"Do not save",priority:0,sentiment:"neutral"}]}});
    expect(await syncEngagementAction({projectId,includeAI:true})).toMatchObject({ok:true});
    expect(state.writes).toHaveLength(2);
    const query=new PgDialect().sqlToQuery(state.writes.find(item=>item.filter).filter);
    expect(query.sql).toContain('"comments"."id"');
    expect(query.params).toContain(commentA);
    expect(query.params).not.toContain(commentB);
    expect(state.drafts.mock.calls[0][0].prompt).toContain(commentA);
    expect(state.drafts.mock.calls[0][0].system).toContain("Creator-selected private reply guidance");
  });
  it("locks the project before assigning a learning-review revision",async()=>{
    state.reads=[[owned],[],[postA],[{platform:"youtube",capturedAt:new Date(),publishedAt:new Date(),metrics:{views:120}}],[],[],[{id:projectId}],[{revision:4}]];
    expect(await syncAnalyticsAction({projectId})).toMatchObject({ok:true});
    expect(state.events).toEqual(["insert:snapshot","lock","insert:learning_review","insert:snapshot"]);
    expect(state.writes.find(item=>item.value?.kind==="learning_review").value).toMatchObject({kind:"learning_review",revision:5,approved:false});
  });
  it("imports a real text-unavailable comment for manual review without inventing an AI answer",async()=>{
    state.remote.mockResolvedValue([{id:"threads-real-comment",body:"",authorName:"actual_viewer"}]);
    state.reads=[[owned],[],[{...postB,platform:"threads"}],[],[{id:commentA,replied:false,body:"[The platform returned this comment without text. Review the original comment before replying.]"}]];
    expect(await syncEngagementAction({projectId})).toMatchObject({ok:true,message:expect.stringContaining("without text")});
    expect(state.writes[0].value).toMatchObject({externalCommentId:"threads-real-comment",sentiment:"risk",priority:80});
    expect(state.drafts).not.toHaveBeenCalled();
  });
  it("does not invoke AI from an ordinary comment sync",async()=>{
    state.reads=[[owned],[],[postA],[],[{id:commentA,replied:false,body:"🔥"}]];
    expect(await syncEngagementAction({projectId})).toMatchObject({ok:true,message:expect.stringContaining("No AI")});expect(state.drafts).not.toHaveBeenCalled();
  });
  it("reports total provider failure honestly and saves its per-platform check",async()=>{
    state.remote.mockRejectedValue(new Error("Account permission missing"));state.reads=[[owned],[],[postA],[],[]];
    expect(await syncEngagementAction({projectId})).toMatchObject({ok:false,error:expect.stringContaining("No platform confirmed")});
    expect(state.writes.at(-1).value.output.platforms).toMatchObject([{platform:"youtube",status:"failed"}]);
  });
  it("preserves saved creator drafts when requesting missing AI drafts",async()=>{
    state.reads=[[owned],[],[postA],[],[{id:commentA,replied:false,body:"Thanks",replyDraft:"My saved edit"}]];
    await syncEngagementAction({projectId,includeAI:true});expect(state.drafts).not.toHaveBeenCalled();
  });
  it("saves a manually edited draft only for an owned unreplied comment, without sending or AI",async()=>{
    state.reads=[[{id:commentA,replied:false}]];
    expect(await saveReplyDraftAction({commentId:commentA,message:"Shukriya!"})).toMatchObject({ok:true,message:expect.stringContaining("No public reply")});
    expect(state.writes[0].value).toEqual({replyDraft:"Shukriya!"});expect(state.drafts).not.toHaveBeenCalled();
    state.reads=[];expect(await saveReplyDraftAction({commentId:commentB,message:"Unowned"})).toMatchObject({ok:false});
    state.reads=[[{id:commentA,replied:true}]];expect(await saveReplyDraftAction({commentId:commentA,message:"Already sent"})).toMatchObject({ok:false});
  });
  it("never imports or drafts a provider-confirmed creator reply as a new viewer comment",async()=>{
    state.remote.mockResolvedValue([{id:"our-reply",body:"Shukriya!",authorName:"creator"}]);
    state.reads=[[owned],[],[postA],[{status:"completed",output:{platform:"youtube",replyId:"our-reply"}}],[{id:commentA,publicationId:"post-a",externalCommentId:"our-reply",body:"Shukriya!",replied:false}]];
    expect(await syncEngagementAction({projectId,includeAI:true})).toMatchObject({ok:true,message:expect.stringContaining("0 real comments")});
    expect(state.writes).toHaveLength(1);expect(state.drafts).not.toHaveBeenCalled();
  });
});
