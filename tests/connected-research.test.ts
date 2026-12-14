import { describe,expect,it } from "vitest";
import type { ChannelDNA } from "@/domain/contracts";
import { buildConnectedTrendQueries } from "@/research/connected";

const dna:ChannelDNA={channelName:"Taste & Dare",niche:"local food challenges",audience:"Hindi viewers",languages:["Hinglish"],regions:["Mumbai"],tone:["funny"],pillars:["FRIENDS' FAVOURITE SPOT — 40%","FOOD ROAST — 30%","RANDOM CHALLENGE — 20%"],promise:"fun local stories",avoid:[],resources:{camera:"phone",teamSize:3,editingLevel:"beginner"}};

describe("connected-platform research queries",()=>{
  it("turns weighted DNA pillars into broad discovery queries",()=>{
    const queries=buildConnectedTrendQueries(dna);
    expect(queries).toContain("FRIENDS' FAVOURITE SPOT");
    expect(queries.some(query=>query.includes("FOOD ROAST")&&query.includes("Mumbai"))).toBe(true);
    expect(queries.every(query=>!query.includes("%"))).toBe(true);
  });

  it("keeps the query set focused and unique",()=>{
    const queries=buildConnectedTrendQueries({...dna,pillars:["Food challenge — 40%","Food challenge — 20%"]});
    expect(queries.length).toBeLessThanOrEqual(4);
    expect(new Set(queries).size).toBe(queries.length);
  });
});
