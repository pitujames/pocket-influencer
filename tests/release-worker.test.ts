import {beforeEach,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({reads:[] as any[][],writes:[] as any[],story:vi.fn(),fingerprint:"fingerprint"}));
vi.mock("server-only",()=>({}));
vi.mock("@/db/client",()=>{
 const db:any={select:()=>{const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,orderBy:()=>q,limit:()=>q,for:()=>q,then:(resolve:any)=>Promise.resolve(state.reads.shift()??[]).then(resolve)};return q;},update:()=>({set:(value:any)=>{state.writes.push(value);const q:any={where:()=>q,returning:async()=>[{id:"job"}],then:(resolve:any)=>Promise.resolve(undefined).then(resolve)};return q;}})};db.transaction=async(fn:any)=>fn(db);return {db};
});
vi.mock("@/integrations/release-context",()=>({releaseFingerprint:()=>state.fingerprint}));
vi.mock("@/domain/publishing-source",()=>({publishingBundle:()=>({reviewed:true,source:{id:"source"},video:{id:"video"},copyId:null,plan:{packages:[]}})}));
vi.mock("@/integrations/publish-context",()=>({connectedPlatformToken:async()=>({externalAccountId:"owner",accessToken:"test-only",scopes:["instagram_business_manage_messages"]}),temporaryMediaUrl:async()=>"https://example.com/asset",providerJson:async(response:Response)=>response.json()}));
vi.mock("@/integrations/story-publish",()=>({publishStory:state.story}));
vi.mock("@/integrations/google",()=>({googleConnection:async()=>({accessToken:"test-only"})}));
import {processReleaseDelivery} from "@/automation/releases";
const destination={platform:"instagram",story:{mode:"automatic",headline:"A test episode",message:"A new video is live",brand:"Test channel",linkSticker:false,assetPathname:"story/project/asset.jpg"},requestedLinks:false};
function setup(platform="instagram",status="published",kind="release_story"){
 const job={id:"job",projectId:"project",type:kind,status:"queued",attempts:0,input:{releaseId:"release",platform,senderId:"viewer",accountId:"owner",receivedAt:Date.now(),text:"link"},output:{}};
 const release={id:"release",kind:"release_approval",revision:1,approved:true,payload:{fingerprint:"fingerprint",destinations:[{...destination,platform,requestedLinks:kind==="requested_link_dm"}]}};
 state.reads=[[job],[{userId:"user",channelId:"channel"}],[release],[{id:"post",status,externalPostId:"external",externalUrl:platform==="youtube"?"https://www.youtube.com/watch?v=external":"https://www.instagram.com/reel/external/"}],[],[release]];
}
beforeEach(()=>{state.reads=[];state.writes=[];state.fingerprint="fingerprint";state.story.mockReset();vi.stubEnv("CREATOR_ENABLE_STORY_PUBLISHING","true");vi.stubEnv("CREATOR_ENABLE_REQUESTED_DMS","true");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({id:"owner",account_type:"BUSINESS"}))));});
it("publishes a prepared Story once and saves the provider receipt independently",async()=>{
 setup();state.story.mockImplementation(async(input:any)=>{await input.onProgress({phase:"publish_requested",containerId:"container"});return {id:"confirmed-story"};});
 await processReleaseDelivery();expect(state.story).toHaveBeenCalledOnce();expect(state.writes).toContainEqual(expect.objectContaining({status:"confirmed",output:expect.objectContaining({postId:"confirmed-story",containerId:"container"})}));
});
it("holds a lost public-send confirmation for review and never retries it",async()=>{
 setup();state.story.mockImplementation(async(input:any)=>{await input.onProgress({phase:"publish_requested",containerId:"container"});throw new Error("Disconnected");});
 await processReleaseDelivery();expect(state.writes).toContainEqual(expect.objectContaining({status:"needs_review"}));expect(state.story).toHaveBeenCalledOnce();
});
it("does not announce a private scheduled YouTube video",async()=>{
 setup("youtube","scheduled");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[{status:{privacyStatus:"private",uploadStatus:"processed"}}]}))));
 await processReleaseDelivery();expect(state.story).not.toHaveBeenCalled();expect(state.writes).toContainEqual(expect.objectContaining({status:"queued",output:expect.objectContaining({phase:"waiting_for_public_post"})}));
});
it.each(["uploaded_private","uploaded_unlisted","processing","needs_review"])("does not announce a %s YouTube upload until it is public and processed",async status=>{
 setup("youtube",status);vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[{status:{privacyStatus:status==="processing"?"public":"private",uploadStatus:"uploaded"}}]}))));
 await processReleaseDelivery();expect(state.story).not.toHaveBeenCalled();expect(state.writes).toContainEqual(expect.objectContaining({status:"queued",output:expect.objectContaining({phase:"waiting_for_public_post"})}));
});
it("reconciles scheduled YouTube only after it is public and processed",async()=>{
 setup("youtube","scheduled");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[{status:{privacyStatus:"public",uploadStatus:"processed"}}]}))));
 await processReleaseDelivery();expect(state.story).not.toHaveBeenCalled();expect(state.writes.some(write=>write.status==="published")).toBe(true);expect(state.writes.some(write=>write.status==="manual_action_required")).toBe(true);
});
it("refuses stale approvals before any provider send",async()=>{
 setup();state.fingerprint="different";await processReleaseDelivery();expect(state.story).not.toHaveBeenCalled();expect(state.writes.some(write=>write.status==="failed")).toBe(true);
});
it("respects paused private replies at delivery time",async()=>{
 setup("instagram","published","requested_link_dm");state.reads.push([{status:"disabled"}]);await processReleaseDelivery();expect(state.writes.some(write=>write.error==="Requested-link delivery is paused.")).toBe(true);expect(fetch).not.toHaveBeenCalled();
});
