import {afterEach,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {publishStory} from "@/integrations/story-publish";
const json=(data:unknown)=>new Response(JSON.stringify(data),{headers:{"Content-Type":"application/json"}});
afterEach(()=>vi.unstubAllGlobals());
it("saves the Instagram container receipt before publishing exactly once",async()=>{
 const fetch=vi.fn().mockResolvedValueOnce(json({id:"container"})).mockResolvedValueOnce(json({status_code:"FINISHED"})).mockResolvedValueOnce(json({id:"story"}));vi.stubGlobal("fetch",fetch);const receipt=vi.fn();
 expect(await publishStory({platform:"instagram",accountId:"account",accessToken:"test-only",imageUrl:"https://example.com/asset",onProgress:receipt})).toEqual({id:"story"});
 expect(fetch).toHaveBeenCalledTimes(3);expect(receipt.mock.calls.map(call=>call[0].phase)).toEqual(["created","publish_requested"]);
 expect(fetch.mock.calls[0][1].body.get("media_type")).toBe("STORIES");
});
it("does not publish an Instagram container rejected during preparation",async()=>{
 const fetch=vi.fn().mockResolvedValueOnce(json({id:"container"})).mockResolvedValueOnce(json({status_code:"ERROR"}));vi.stubGlobal("fetch",fetch);
 await expect(publishStory({platform:"instagram",accountId:"account",accessToken:"test-only",imageUrl:"https://example.com/asset",onProgress:vi.fn()})).rejects.toThrow("needs review");expect(fetch).toHaveBeenCalledTimes(2);
});
it("requires a Facebook Story receipt and does not invent a permalink",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(json({id:"photo"})).mockResolvedValueOnce(json({success:true})));
 await expect(publishStory({platform:"facebook",accountId:"page",accessToken:"test-only",imageUrl:"https://example.com/asset",onProgress:vi.fn()})).rejects.toThrow("confirm the Story ID");
});
