import {afterEach,describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {dnaResearchQueries,findNicheVideos} from "@/research/niche-youtube";
import {testDNA} from "./fixtures/crew-plan";
const creatorId=`UC${"a".repeat(22)}`,now=Date.parse("2026-10-28T06:00:00Z"),channelId="00000000-0000-4000-8000-000000000001";
const json=(value:unknown)=>new Response(JSON.stringify(value),{status:200});
const input={channelId,dnaUpdatedAt:new Date(now).toISOString(),dna:{...testDNA,baseLocation:"Thane"},accessToken:"isolated-test-token",now};
afterEach(()=>vi.unstubAllGlobals());
describe("bounded DNA-based public research",()=>{
  it("prioritises local challenge mechanics and wider Hindi bill-rivalry references",()=>{const queries=dnaResearchQueries({...testDNA,niche:"Short-form food entertainment with friends, food challenges and loser pays the bill",baseLocation:"Thane"});expect(queries[0]).toContain("Thane");expect(queries[0]).toContain("challenge dare game");expect(queries[1]).toContain("friends loser pays bill Hindi");expect(queries[1]).not.toContain("Thane");expect(queries.join(" ")).not.toContain("street food");});
  it("uses the saved niche and region, not a hard-coded food niche for every channel",()=>{const queries=dnaResearchQueries({...testDNA,niche:"Software developer tools",contentFormat:"Software demos",promise:"Useful software",episodeFlow:"Show a tool",pillars:["Coding demos — 60%"],regions:["London"],baseLocation:"London"});expect(queries.join(" ")).toContain("London");expect(queries.join(" ")).not.toMatch(/food|60%/i);expect(queries.length).toBeLessThanOrEqual(2);});
  it("uses fixed official endpoints and returns captured public metadata with null missing counts",async()=>{
    const fetcher=vi.fn(async(url:URL)=>{const path=url.pathname.split("/").at(-1);if(path==="search")return json({items:[{id:{videoId:"AAAAAAAAAAA"}}]});if(path==="videos")return json({items:[{id:"AAAAAAAAAAA",snippet:{title:"Thane food challenge",channelId:creatorId,channelTitle:"Example",publishedAt:"2026-10-25T00:00:00Z"},contentDetails:{duration:"PT50S"},statistics:{viewCount:"0"}}]});if(path==="channels")return json({items:[{id:creatorId,statistics:{hiddenSubscriberCount:true,subscriberCount:"10"},contentDetails:{relatedPlaylists:{uploads:"UUexample"}}}]});return json({items:[]});});vi.stubGlobal("fetch",fetcher);
    const result=await findNicheVideos(input);expect(result.videos).toHaveLength(1);expect(result.videos[0]).toMatchObject({views:0,followers:null,durationSeconds:50,capturedAt:new Date(now).toISOString()});expect(JSON.stringify(result)).not.toContain(input.accessToken);expect(JSON.stringify(result)).not.toContain("https://evil");expect(fetcher.mock.calls.length).toBeLessThanOrEqual(8);for(const [url] of fetcher.mock.calls)expect(url.origin).toBe("https://www.googleapis.com");
  });
  it("rejects actual topic-drift patterns and own uploads before spending baseline reads",async()=>{
    const own=`UC${"o".repeat(22)}`,foreign=`UC${"f".repeat(22)}`;
    const rows=[
      {id:"AAAAAAAAAAA",title:"No glue paper Gift Box DIY",creator:foreign},
      {id:"BBBBBBBBBBB",title:"Diwali Rocket Patakhe",creator:foreign},
      {id:"CCCCCCCCCCC",title:"Indian bike driving cheat code",creator:foreign},
      {id:"DDDDDDDDDDD",title:"Food challenge loser pays bill",creator:own},
      {id:"EEEEEEEEEEE",title:"Thane waffles food challenge",creator:creatorId},
    ];
    const fetcher=vi.fn(async(url:URL)=>{
      const path=url.pathname.split("/").at(-1);
      if(path==="search")return json({items:rows.map(row=>({id:{videoId:row.id}}))});
      if(path==="videos")return json({items:rows.map(row=>({id:row.id,snippet:{title:row.title,channelId:row.creator,channelTitle:"Fictional",publishedAt:"2026-10-25T00:00:00Z"},statistics:{viewCount:"9000000"},contentDetails:{duration:"PT40S"}}))});
      if(path==="channels"){expect(url.searchParams.get("id")).toBe(creatorId);return json({items:[{id:creatorId,statistics:{subscriberCount:"250"}}]});}
      throw new Error("An irrelevant baseline was queried");
    });vi.stubGlobal("fetch",fetcher);
    const result=await findNicheVideos({...input,ownCreatorId:own});expect(result.videos.map(row=>row.id)).toEqual(["EEEEEEEEEEE"]);expect(result.warnings.join(" ")).toContain("Excluded own-channel");expect(fetcher.mock.calls.length).toBeLessThanOrEqual(8);
  });
  it("fails honestly at quota exhaustion with no alternate account, key or paid provider",async()=>{const fetcher=vi.fn(async()=>new Response(JSON.stringify({error:{errors:[{reason:"quotaExceeded"}]}}),{status:403}));vi.stubGlobal("fetch",fetcher);await expect(findNicheVideos(input)).rejects.toThrow("No paid fallback");expect(fetcher).toHaveBeenCalledTimes(dnaResearchQueries(input.dna).length);});
  it("does not fabricate videos for an empty search and strips all credentials from the saved shape",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>json({items:[]})));const result=await findNicheVideos(input);expect(result.videos).toEqual([]);expect(result.warnings.join(" ")).toContain("No results were invented");expect(Object.keys(result)).not.toContain("accessToken");expect(Object.keys(result)).not.toContain("dna");});
  it("preserves a successful search when another source request fails",async()=>{let searches=0;vi.stubGlobal("fetch",vi.fn(async(url:URL)=>url.pathname.endsWith("/search")&&++searches===1?new Response("unavailable",{status:500}):json({items:[]})));const result=await findNicheVideos(input);expect(result.warnings.join(" ")).toContain("One DNA search");});
});
