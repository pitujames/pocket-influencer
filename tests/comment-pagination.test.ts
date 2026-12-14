import {afterEach,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
vi.mock("@/integrations/publish-context",()=>({providerJson:async(response:Response)=>response.json()}));
import {fetchRemoteComments,fetchRemoteMetrics} from "@/integrations/engagement";
const response=(data:unknown)=>new Response(JSON.stringify(data));
afterEach(()=>vi.unstubAllGlobals());
it("follows YouTube page tokens instead of silently stopping at 100",async()=>{
 const item=(id:string)=>({id:`thread-${id}`,snippet:{topLevelComment:{id,snippet:{textOriginal:"Thanks",authorDisplayName:"Viewer"}}}});
 const fetch=vi.fn().mockResolvedValueOnce(response({items:[item("one")],nextPageToken:"second"})).mockResolvedValueOnce(response({items:[item("two")]}));vi.stubGlobal("fetch",fetch);
 expect(await fetchRemoteComments("youtube","post","test-only")).toHaveLength(2);expect(new URL(fetch.mock.calls[1][0]).searchParams.get("pageToken")).toBe("second");
});
it("follows same-endpoint Meta cursors without trusting arbitrary next URLs",async()=>{
 const fetch=vi.fn().mockResolvedValueOnce(response({data:[{id:"one",text:"🔥"}],paging:{next:"https://untrusted.test/secret",cursors:{after:"second"}}})).mockResolvedValueOnce(response({data:[{id:"one",text:"🔥"},{id:"two",text:"❤️"}]}));vi.stubGlobal("fetch",fetch);
 expect(await fetchRemoteComments("instagram","post","test-only")).toHaveLength(2);const url=new URL(fetch.mock.calls[1][0]);expect(url.hostname).toBe("graph.instagram.com");expect(url.searchParams.get("after")).toBe("second");
});
it("stops repeated cursors and reports a partial conversation",async()=>{
 const fetch=vi.fn().mockImplementation(async()=>response({data:[{id:"one",text:"🔥"}],paging:{next:"next",cursors:{after:"same"}}}));vi.stubGlobal("fetch",fetch);const partial=vi.fn();
 await fetchRemoteComments("instagram","post","test-only",{onTruncated:partial});expect(fetch).toHaveBeenCalledTimes(2);expect(partial).toHaveBeenCalled();
});
it("does not call malformed provider responses a verified empty discussion",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response({unexpected:true})));
 await expect(fetchRemoteComments("facebook","post","test-only")).rejects.toThrow("not a verified empty");
});
it("keeps Threads shares, reposts and quotes distinct instead of double-counting",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response({data:[{name:"shares",values:[{value:3}]},{name:"reposts",values:[{value:2}]},{name:"quotes",values:[{value:1}]}]})));
 expect(await fetchRemoteMetrics("threads","post","test-only")).toMatchObject({shares:3,reposts:2,quotes:1});
});
