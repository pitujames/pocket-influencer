import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChannelDNA } from "@/domain/contracts";
import { buildYouTubeQueries, buildChallengeQueries, cleanPillarLabel, youtubeSource } from "@/research/youtube";

const dna: ChannelDNA = {
  channelName: "The Food Show",
  niche: "Local food entertainment and funny bill-paying challenges in Thane and Mumbai",
  audience: "Hindi and Marathi speaking viewers aged 16 to 34",
  languages: ["Hindi", "Marathi", "Hinglish"],
  regions: ["Thane", "Mumbai", "Maharashtra"],
  tone: ["funny", "creator-led"],
  pillars: ["Food challenges", "Budget food discoveries", "Friend reactions"],
  promise: "Funny local food challenges",
  avoid: ["fake results"],
  resources: { camera: "phone", teamSize: 2, editingLevel: "beginner" },
};

afterEach(() => vi.unstubAllGlobals());

describe("YouTube research", () => {
  it("creates concise, distinct DNA searches instead of one over-specific profile query", () => {
    const queries = buildYouTubeQueries(dna);
    expect(queries.length).toBeGreaterThan(1);
    expect(new Set(queries).size).toBe(queries.length);
    expect(queries.every(query => query.length <= 90)).toBe(true);
    expect(queries.some(query => /food challenge/i.test(query))).toBe(true);
    expect(queries.some(query => /thane/i.test(query))).toBe(true);
    expect(queries.some(query => /viral food spots thane/i.test(query))).toBe(true);
  });

  it("treats pillar percentages as strategy metadata, not search keywords", () => {
    expect(cleanPillarLabel("FRIENDS' FAVOURITE SPOT — 40%")).toBe("FRIENDS' FAVOURITE SPOT");
    const queries = buildYouTubeQueries({ ...dna, pillars: ["FRIENDS' FAVOURITE SPOT — 40%", "COMEDY: 10%"] });
    expect(queries.every(query => !/\b(?:40|10)\b|%/.test(query))).toBe(true);
  });

  it("reserves searches and evidence for challenges even when place results are full", async () => {
    const profile={...dna,directCompetitors:["Rival One","Rival Two","Rival Three","Rival Four","Rival Five"]};
    const queries=buildYouTubeQueries(profile);
    expect(queries.length).toBeLessThanOrEqual(10);
    expect(buildChallengeQueries(profile).every(query=>queries.includes(query))).toBe(true);
    expect(profile.directCompetitors.every(name=>queries.some(query=>query.includes(name)))).toBe(true);
    const requests:URL[]=[];
    vi.stubGlobal("fetch",vi.fn(async(input:string|URL|Request)=>{
      const url=new URL(String(input));requests.push(url);
      if(!url.pathname.endsWith("/search"))return new Response(JSON.stringify({items:[]}));
      const query=url.searchParams.get("q")??"";
      const group=query.startsWith("Rival")?"competitor":buildChallengeQueries(profile).includes(query)?"challenge":"place";
      return new Response(JSON.stringify({items:Array.from({length:8},(_,index)=>({id:{videoId:`${group}-${index}`},snippet:{title:`${group} source ${index}`,channelTitle:"Observed source",publishedAt:"2026-10-01T10:00:00Z"}}))}));
    }));
    const evidence=await youtubeSource.search({dna:profile,limit:8,accessToken:"test-token"});
    expect(evidence.some(item=>item.url.includes("challenge-"))).toBe(true);
    expect(evidence.some(item=>item.url.includes("competitor-"))).toBe(true);
    expect(evidence.some(item=>item.url.includes("place-"))).toBe(true);
    expect(new Set(evidence.map(item=>item.url)).size).toBe(evidence.length);
    expect(requests.filter(url=>url.pathname.endsWith("/search"))).toHaveLength(queries.length);
  });

  it("keeps successful research when one query fails",async()=>{
    vi.stubGlobal("fetch",vi.fn(async(input:string|URL|Request)=>{
      const url=new URL(String(input));
      if(!url.pathname.endsWith("/search"))return new Response(JSON.stringify({items:[]}));
      if((url.searchParams.get("q")??"").includes("viral food spots"))return new Response("busy",{status:503});
      return new Response(JSON.stringify({items:[{id:{videoId:"verified"},snippet:{title:"Actual public video",publishedAt:"2026-10-01T10:00:00Z"}}]}));
    }));
    const evidence=await youtubeSource.search({dna,limit:6,accessToken:"test-token"});
    expect(evidence).toHaveLength(1);
    expect(evidence[0].url).toContain("verified");
  });

  it("broadens the date window, deduplicates videos, and preserves the real publish date", async () => {
    const requests: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      requests.push(new URL(String(input)));
      if (requests.length < 3) return new Response(JSON.stringify({ items: [] }), { status: 200 });
      return new Response(JSON.stringify({ items: [
        { id: { videoId: "real-video" }, snippet: { title: "Mumbai Food Challenge", channelTitle: "Real Creator", publishedAt: "2026-08-01T10:00:00.000Z" } },
        { id: { videoId: "real-video" }, snippet: { title: "Duplicate", publishedAt: "2026-08-01T10:00:00.000Z" } },
      ] }), { status: 200 });
    }));

    const evidence = await youtubeSource.search({ dna, limit: 12, accessToken: "connected-user-token" });

    expect(requests.length).toBeGreaterThanOrEqual(3);
    expect(new Date(requests[2].searchParams.get("publishedAfter")!).getTime())
      .toBeLessThan(Date.now() - 300 * 86_400_000);
    expect(evidence).toHaveLength(1);
    expect(evidence[0].url).toContain("real-video");
    expect(evidence[0].capturedAt).toBe("2026-08-01T10:00:00.000Z");
  });
});
