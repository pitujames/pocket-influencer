import {describe,expect,it} from "vitest";
import type {ChannelDNA} from "@/domain/contracts";
import {buildDiscoveryPlan,competitorSearchTarget} from "@/research/query-plan";
import {buildYouTubeQueries} from "@/research/youtube";

const dna:ChannelDNA={channelName:"Taste & Dare",contentFormat:"People-led food challenge game show",niche:"Local food challenges with real people",audience:"Young food lovers",languages:["Hinglish"],baseLocation:"Thane",regions:["Thane"],episodeFlow:"Person chooses a favourite place, plays a game, winner eats and loser pays.",nonNegotiables:["participant","exact game"],tone:["funny"],pillars:["friends","followers","random people"],promise:"Real challenge and payoff every time",avoid:["copied trends"],directCompetitors:["Local Food Rival","Thane Challenge Crew"],formatInspirations:["MrBeast","Game Show Hero"],resources:{camera:"Phone",teamSize:3,editingLevel:"beginner"}};

describe("competitive context separation",()=>{
  it("creates market-gap searches from competitors, never inspirations",()=>{
    const plan=buildDiscoveryPlan(dna);
    expect(plan.competitorQueries.join(" ")).toContain("Local Food Rival");
    expect(JSON.stringify(plan)).not.toContain("MrBeast");
    expect(JSON.stringify(plan)).not.toContain("Game Show Hero");
  });
  it("lets YouTube inspect competitors without turning inspirations into trend queries",()=>{
    const queries=buildYouTubeQueries(dna).join(" ");
    expect(queries).toContain("Local Food Rival");
    expect(queries).not.toContain("MrBeast");
    expect(queries).not.toContain("Game Show Hero");
  });
  it("uses the YouTube handle from a cross-platform label without polluting the query",()=>{
    expect(competitorSearchTarget("Ashutosh Jadhav — YouTube @TheFoodzSpecial / Instagram @the.foodzspecial7")).toBe("@TheFoodzSpecial");
    expect(competitorSearchTarget("Almas on a Plate — Instagram @almas.on.a.plate")).toBe("Almas on a Plate");
  });
});
