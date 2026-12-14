import {beforeEach,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({user:{id:"owner"} as {id:string}|null,workspace:null as any,signed:vi.fn(),get:vi.fn(),reads:[] as any[][]}));
vi.mock("server-only",()=>({}));vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/data/publish",()=>({loadPublishWorkspace:async()=>state.workspace}));
vi.mock("@/integrations/publish-context",()=>({temporaryMediaUrl:state.signed}));
vi.mock("@vercel/blob",()=>({get:state.get}));
vi.mock("@/db/client",()=>({db:{select:()=>{const q:any={from:()=>q,innerJoin:()=>q,where:()=>q,then:(resolve:any)=>Promise.resolve(state.reads.shift()??[]).then(resolve)};return q;}}}));
import {GET as video} from "@/app/api/final-video/route";
import {GET as artwork} from "@/app/api/story-asset/route";
const project="00000000-0000-4000-8000-000000000001";
beforeEach(()=>{vi.clearAllMocks();state.user={id:"owner"};state.workspace=null;state.reads=[];});
it("does not sign or read private assets for anonymous or cross-user requests",async()=>{
 state.user=null;expect((await video(new Request(`https://example.com/api/final-video?project=${project}`))).status).toBe(401);
 state.user={id:"other"};expect((await video(new Request(`https://example.com/api/final-video?project=${project}`))).status).toBe(404);
 expect((await artwork(new Request(`https://example.com/api/story-asset?project=${project}&job=${project}`))).status).toBe(404);
 expect(state.signed).not.toHaveBeenCalled();expect(state.get).not.toHaveBeenCalled();
});
it("never signs a foreign project pathname even in a malformed artifact",async()=>{
 state.workspace={video:{pathname:"final/another-project/private.mp4"}};
 expect((await video(new Request(`https://example.com/api/final-video?project=${project}`))).status).toBe(404);expect(state.signed).not.toHaveBeenCalled();
});
it("streams a valid video byte range without revealing the signed URL",async()=>{
 state.workspace={video:{pathname:`final/${project}/video.mp4`}};state.signed.mockResolvedValue("https://storage.example.com/private?token=hidden");
 const fetch=vi.fn().mockResolvedValue(new Response("bytes",{status:206,headers:{"Content-Type":"video/mp4","Content-Range":"bytes 0-4/10"}}));vi.stubGlobal("fetch",fetch);
 const result=await video(new Request(`https://example.com/api/final-video?project=${project}`,{headers:{Range:"bytes=0-4"}}));
 expect(result.status).toBe(206);expect(result.headers.get("Content-Range")).toBe("bytes 0-4/10");expect(result.headers.get("Cache-Control")).toContain("no-store");expect(result.headers.get("location")).toBeNull();
 expect(fetch.mock.calls[0][1].headers.Range).toBe("bytes=0-4");vi.unstubAllGlobals();
});
it("rejects multi-range requests before reading storage",async()=>{
 state.workspace={video:{pathname:`final/${project}/video.mp4`}};
 expect((await video(new Request(`https://example.com/api/final-video?project=${project}`,{headers:{Range:"bytes=0-4,8-10"}}))).status).toBe(416);expect(state.signed).not.toHaveBeenCalled();
});
it("previews only the selected owned platform rendition, never a requested arbitrary file",async()=>{
 const path=`rendition/${project}/youtube-cut.mp4`;
 state.workspace={video:{pathname:`final/${project}/base.mp4`},platformVideos:[{platform:"youtube",variant:true,video:{pathname:path}}]};
 state.signed.mockResolvedValue("https://storage.example.com/private?token=hidden");const fetch=vi.fn().mockResolvedValue(new Response("bytes",{headers:{"Content-Type":"video/mp4"}}));vi.stubGlobal("fetch",fetch);
 try{const result=await video(new Request(`https://example.com/api/final-video?project=${project}&platform=youtube`));expect(result.status).toBe(200);expect(state.signed).toHaveBeenCalledWith(path);expect(result.headers.get("location")).toBeNull();expect(result.headers.get("Cache-Control")).toContain("no-store");}
 finally{vi.unstubAllGlobals();}
});
it("rejects invalid platforms and foreign rendition paths without signing them",async()=>{
 state.workspace={video:{pathname:`final/${project}/base.mp4`},platformVideos:[{platform:"youtube",variant:true,video:{pathname:"rendition/another-project/private.mp4"}}]};
 expect((await video(new Request(`https://example.com/api/final-video?project=${project}&platform=unknown`))).status).toBe(400);
 expect((await video(new Request(`https://example.com/api/final-video?project=${project}&platform=youtube`))).status).toBe(404);
 expect((await video(new Request(`https://example.com/api/final-video?project=${project}&platform=instagram`))).status).toBe(404);
 expect(state.signed).not.toHaveBeenCalled();
});
it("does not fetch preview paths without ownership and an approved matching artifact",async()=>{
 const path=`story/${project}/approved.jpg`;
 expect((await artwork(new Request(`https://example.com/api/story-asset?project=${project}&path=${path}`))).status).toBe(404);
 state.reads=[[{id:project}],[]];
 expect((await artwork(new Request(`https://example.com/api/story-asset?project=${project}&path=${path}`))).status).toBe(404);
 state.reads=[[{id:project}]];
 expect((await artwork(new Request(`https://example.com/api/story-asset?project=${project}&path=story/other/approved.jpg`))).status).toBe(404);
 expect(state.get).not.toHaveBeenCalled();
});
it("streams an approved owned Story inline without exposing storage credentials",async()=>{
 const path=`story/${project}/approved.jpg`;
 state.reads=[[{id:project}],[{payload:{pathname:path}}]];
 state.get.mockResolvedValue({statusCode:200,stream:new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode("image"));controller.close();}})});
 const response=await artwork(new Request(`https://example.com/api/story-asset?project=${project}&path=${encodeURIComponent(path)}`));
 expect(response.status).toBe(200);expect(response.headers.get("Content-Disposition")).toBe("inline");
 expect(response.headers.get("Cache-Control")).toContain("no-store");expect(response.headers.get("location")).toBeNull();
 expect(state.get).toHaveBeenCalledWith(path,{access:"private",useCache:false});
});
