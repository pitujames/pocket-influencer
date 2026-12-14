import {afterEach,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {fetchRemoteMetrics} from "@/integrations/engagement";
afterEach(()=>vi.unstubAllGlobals());
it("keeps verified saves including zero when another insight is unavailable",async()=>{
 const fetch=vi.fn(async(url:string|URL)=>{
  const metric=new URL(String(url)).searchParams.get("metric");
  if(!metric)return new Response(JSON.stringify({like_count:3,comments_count:2}));
  if(metric==="shares")return new Response(JSON.stringify({error:{message:"Metric unavailable"}}),{status:400});
  const values:Record<string,number>={saved:0,reach:10,views:15,ig_reels_avg_watch_time:2500,ig_reels_video_view_total_time:30000};
  return new Response(JSON.stringify({data:[{name:metric,values:[{value:values[metric]}]}]}));
 });vi.stubGlobal("fetch",fetch);
 expect(await fetchRemoteMetrics("instagram","test-post","test-only")).toMatchObject({likes:3,comments:2,saves:0,shares:undefined,reach:10,views:15,averageViewDurationSeconds:2.5,watchTimeSeconds:30});
 expect(fetch).toHaveBeenCalledTimes(7);
});
