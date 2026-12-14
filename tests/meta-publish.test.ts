import {afterEach,expect,it,vi} from "vitest";
import type {PlatformPackage} from "@/domain/contracts";
vi.mock("server-only",()=>({}));
vi.mock("@/integrations/publish-context",()=>({providerJson:async(response:Response)=>{
 const body=await response.json();if(!response.ok)throw new Error("Provider rejected the request");return body;
}}));
import {publishInstagram,publishThreads,publishFacebook} from "@/integrations/meta-publish";
const item:PlatformPackage={platform:"threads",title:"Channel intro",hook:"Welcome",caption:"TASTE & DARE ka intro",keywords:[],hashtags:["TasteAndDare"],cta:"Apna food spot batao",sourceArtifactId:"source"};
const json=(body:unknown)=>new Response(JSON.stringify(body),{status:200,headers:{"Content-Type":"application/json"}});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
function requests(platform:"threads"|"instagram",state="FINISHED"){
 const fetcher=vi.fn(async(input:string|URL,init?:RequestInit)=>{
  const url=new URL(input);
  if(url.pathname.endsWith(platform==="threads"?"/threads":"/media"))return json({id:"container"});
  if(url.pathname.endsWith("/container")){
   const field=platform==="threads"?"status":"status_code";
   // Mimic the real provider: a field from another container schema is invalid.
   if(url.searchParams.get("fields")!==`${field},error_message`)return new Response("{}",{status:400});
   return json({[field]:state,error_message:state==="ERROR"?"Processing failed":null});
  }
  if(init?.method==="POST")return json({id:"post"});
  return json({permalink:`https://example.com/${platform}/post`});
 });
 vi.stubGlobal("fetch",fetcher);return fetcher;
}
it("polls Threads using its status field, then publishes exactly once",async()=>{
 const fetcher=requests("threads");
 expect(await publishThreads("account","test-token","https://example.com/video.mp4",item)).toMatchObject({id:"post"});
 expect(fetcher.mock.calls.filter(([url])=>String(url).endsWith("/threads_publish"))).toHaveLength(1);
});
it("keeps Instagram's status_code polling compatible",async()=>{
 requests("instagram");
 expect(await publishInstagram("account","test-token","https://example.com/video.mp4",{...item,platform:"instagram"})).toMatchObject({id:"post"});
});
it("checkpoints the container before a publish request, then records its confirmed post ID",async()=>{
 requests("instagram");const onProgress=vi.fn();await publishInstagram("account","test-token","https://example.com/video.mp4",{...item,platform:"instagram"},{onProgress});
 expect(onProgress.mock.calls.map(([value])=>value)).toEqual([{containerId:"container",phase:"created"},{containerId:"container",phase:"ready"},{containerId:"container",phase:"publish_requested"},{containerId:"container",phase:"published",postId:"post"}]);
});
it("retains a created container receipt when media processing fails before public dispatch",async()=>{
 requests("threads","ERROR");const onProgress=vi.fn();await expect(publishThreads("account","test-token","https://example.com/video.mp4",item,{onProgress})).rejects.toThrow();
 expect(onProgress).toHaveBeenCalledExactlyOnceWith({containerId:"container",phase:"created"});
});
it.each(["ERROR","PUBLISHED"])("never dispatches publication for a container already %s",async state=>{
 const fetcher=requests("threads",state);
 await expect(publishThreads("account","test-token","https://example.com/video.mp4",item)).rejects.toThrow();
 expect(fetcher.mock.calls.some(([url])=>String(url).endsWith("/threads_publish"))).toBe(false);
});
it("persists the Facebook receipt before checking public processing and requires both public and ready",async()=>{
 const onProgress=vi.fn(),fetcher=vi.fn(async(_input:string|URL,init?:RequestInit)=>{if(init?.method==="POST")return json({id:"facebook-video"});expect(onProgress).toHaveBeenCalledWith({containerId:"facebook-video",phase:"publish_requested",postId:"facebook-video"});return json({published:true,status:{video_status:"ready"}});});vi.stubGlobal("fetch",fetcher);
 expect(await publishFacebook("page","test-token","https://example.test/video.mp4",{...item,platform:"facebook"},{onProgress})).toMatchObject({id:"facebook-video"});
 expect(onProgress).toHaveBeenLastCalledWith({containerId:"facebook-video",phase:"published",postId:"facebook-video"});expect(fetcher).toHaveBeenCalledTimes(2);
});
it("an upload ID with missing Facebook status is held instead of called published",async()=>{
 const onProgress=vi.fn();vi.stubGlobal("fetch",vi.fn(async(_input:string|URL,init?:RequestInit)=>json(init?.method==="POST"?{id:"facebook-video"}:{})));
 await expect(publishFacebook("page","test-token","https://example.test/video.mp4",{...item,platform:"facebook"},{onProgress})).rejects.toThrow("public processing status is unavailable");expect(onProgress).toHaveBeenCalledExactlyOnceWith({containerId:"facebook-video",phase:"publish_requested",postId:"facebook-video"});
});
it("waits through a Facebook processing response without uploading another video",async()=>{
 vi.useFakeTimers({toFake:["setTimeout","clearTimeout"]});let reads=0;const fetcher=vi.fn(async(_input:string|URL,init?:RequestInit)=>json(init?.method==="POST"?{id:"facebook-video"}:{published:true,status:{video_status:++reads===1?"processing":"ready"}}));vi.stubGlobal("fetch",fetcher);
 const result=publishFacebook("page","test-token","https://example.test/video.mp4",{...item,platform:"facebook"});await vi.waitFor(()=>expect(reads).toBe(1));await vi.advanceTimersByTimeAsync(5001);await expect(result).resolves.toMatchObject({id:"facebook-video"});expect(fetcher.mock.calls.filter(([,init])=>init?.method==="POST")).toHaveLength(1);
});
