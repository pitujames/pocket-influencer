import {afterEach,describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {fetchRemoteMetrics} from "@/integrations/engagement";
const json=(value:unknown)=>new Response(JSON.stringify(value),{status:200});
afterEach(()=>vi.unstubAllGlobals());
describe("owner-authorized video comparison metadata",()=>{
  it("collects duration and orientation without storing remote filenames",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>json({items:[{statistics:{viewCount:"0"},contentDetails:{duration:"PT59S"},fileDetails:{fileName:"PRIVATE_FILENAME",videoStreams:[{widthPixels:2160,heightPixels:3840}]}}]})));const result=await fetchRemoteMetrics("youtube","test-video","test-only",{scope:"youtube.readonly"});expect(result).toMatchObject({views:0,durationSeconds:59,verticalVideo:1});expect(JSON.stringify(result)).not.toContain("PRIVATE_FILENAME");});
  it("retains basic metrics when file details are not allowed, leaving orientation unknown",async()=>{const fetcher=vi.fn().mockResolvedValueOnce(new Response("denied",{status:403})).mockResolvedValueOnce(json({items:[{statistics:{viewCount:"10"},contentDetails:{duration:"PT2M"}}]}));vi.stubGlobal("fetch",fetcher);const result=await fetchRemoteMetrics("youtube","test-video","test-only",{scope:"youtube.readonly"});expect(result).toMatchObject({views:10,durationSeconds:120});expect(result).not.toHaveProperty("verticalVideo");expect(fetcher).toHaveBeenCalledTimes(2);});
});
