import { afterEach,describe,expect,it,vi } from "vitest";
import type { ChannelDNA } from "@/domain/contracts";
import { gdeltSource,wikipediaSource } from "@/research/open-web";

const dna:ChannelDNA={channelName:"Taste & Dare",niche:"local food entertainment",audience:"young food lovers",languages:["Hinglish"],regions:["Thane"],tone:["funny"],pillars:["Food discoveries","Food challenges"],promise:"useful fun food videos",avoid:[],resources:{camera:"phone",teamSize:2,editingLevel:"beginner"}};
afterEach(()=>vi.unstubAllGlobals());

describe("open-web opportunity sources",()=>{
  it("turns GDELT articles into attributed news-pulse evidence",async()=>{
    vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({articles:[{url:"https://example.com/story",title:"A new local food market opens",seendate:"20261003T120000Z",domain:"example.com",sourcecountry:"India"}]}),{status:200})));
    const result=await gdeltSource.search({dna,limit:3});
    expect(result[0]).toMatchObject({platform:"gdelt",signalType:"public_trend",url:"https://example.com/story"});
    expect(result[0].capturedAt).toBe("2026-10-03T12:00:00.000Z");
  });

  it("compares two Wikipedia windows instead of calling total views a trend",async()=>{
    vi.stubGlobal("fetch",vi.fn(async(input:string|URL|Request)=>{
      const url=String(input);
      if(url.includes("w/api.php"))return new Response(JSON.stringify({query:{search:[{title:"Misal pav",snippet:"A Maharashtrian dish"}]}}),{status:200});
      return new Response(JSON.stringify({items:[...Array.from({length:30},()=>({views:10})),...Array.from({length:30},()=>({views:20}))]}),{status:200});
    }));
    const result=await wikipediaSource.search({dna,limit:3});
    expect(result[0]).toMatchObject({platform:"wikipedia",signalType:"search_demand"});
    expect(result[0].excerpt).toContain("Movement: +100%");
  });
});
