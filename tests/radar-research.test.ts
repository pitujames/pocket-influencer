import { describe, expect, it, vi } from "vitest";
import type { ChannelDNA } from "../src/domain/contracts";
import { collectRadarEvidence } from "../src/radar/research";
import type { ResearchSource } from "../src/research/types";

const dna: ChannelDNA = { channelName: "Test", niche: "local food challenges", audience: "Hindi viewers", languages: ["Hinglish"], regions: ["Mumbai"], tone: ["funny"], pillars: ["food challenge"], promise: "fun local stories", avoid: [], resources: { camera: "phone", teamSize: 2, editingLevel: "beginner" } };

describe("Radar research pipeline", () => {
  it("keeps working evidence when another connected source fails", async () => {
    const sources: ResearchSource[] = [
      { platform: "youtube", health: () => ({ platform: "youtube", status: "available", reason: "connected" }), search: async () => [{ id: "real-1", platform: "youtube", url: "https://youtube.com/watch?v=1", title: "Real source", capturedAt: new Date().toISOString(), status: "live" }] },
      { platform: "instagram", health: () => ({ platform: "instagram", status: "available", reason: "connected" }), search: async () => { throw new Error("rate limited"); } },
    ];
    const result = await collectRadarEvidence({ dna, contexts: {}, sources });
    expect(result.evidence.map(item => item.id)).toEqual(["real-1"]);
    expect(result.sources.find(item => item.platform === "instagram")?.status).toBe("unavailable");
  });

  it("times out a stuck source without losing the sources that already worked",async()=>{
    vi.useFakeTimers();
    try {
      const sources:ResearchSource[]=[
        {platform:"youtube",health:()=>({platform:"youtube",status:"available",reason:"ready"}),search:()=>new Promise(()=>{})},
        {platform:"google_places",health:()=>({platform:"google_places",status:"available",reason:"ready"}),search:async()=>[{id:"place",platform:"google_places",url:"https://maps.google.com/place",title:"Actual place",capturedAt:new Date().toISOString(),status:"live"}]},
      ];
      const pending=collectRadarEvidence({dna,contexts:{},sources,sourceTimeoutMs:50});
      await vi.advanceTimersByTimeAsync(51);
      const result=await pending;
      expect(result.evidence.map(item=>item.id)).toEqual(["place"]);
      expect(result.sources.find(item=>item.platform==="youtube")?.status).toBe("unavailable");
      expect(vi.getTimerCount()).toBe(0);
    }finally{vi.useRealTimers();}
  });

  it("rejects invalid evidence and removes duplicates", async () => {
    const source: ResearchSource = { platform: "youtube", health: () => ({ platform: "youtube", status: "available", reason: "connected" }), search: async () => [
      { id: "one", platform: "youtube", url: "https://youtube.com/watch?v=1", title: "First", capturedAt: new Date().toISOString(), status: "live" },
      { id: "two", platform: "youtube", url: "https://youtube.com/watch?v=1", title: "Duplicate", capturedAt: new Date().toISOString(), status: "live" },
      { id: "bad", platform: "youtube", url: "javascript:alert(1)", title: "Bad", capturedAt: new Date().toISOString(), status: "live" },
    ] };
    const result = await collectRadarEvidence({ dna, contexts: {}, sources: [source] });
    expect(result.evidence.map(item => item.id)).toEqual(["one"]);
  });

  it("round-robins sources so one busy API cannot crowd out the rest",async()=>{
    const make=(platform:"youtube"|"instagram",count:number):ResearchSource=>({platform,health:()=>({platform,status:"available",reason:"ready"}),search:async()=>Array.from({length:count},(_,index)=>({id:`${platform}-${index}`,platform,url:`https://example.com/${platform}/${index}`,title:`${platform} ${index}`,capturedAt:new Date().toISOString(),status:"live" as const}))});
    const result=await collectRadarEvidence({dna,contexts:{},sources:[make("youtube",5),make("instagram",5)],perSourceLimit:5,totalLimit:4});
    expect(result.evidence.map(item=>item.platform)).toEqual(["youtube","instagram","youtube","instagram"]);
  });
});

