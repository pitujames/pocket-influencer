import { describe, expect, it } from "vitest";
import { radarBatchCapacity, radarPage } from "@/radar/capacity";
import { summarizePlayableGame } from "@/radar/game-summary";
import { withinRadarRadius } from "@/radar/location-scope";

describe("honest Radar batches and playable card summaries",()=>{
  it("requests no more than two ideas and stops at the saved-set limit",()=>{
    expect(radarBatchCapacity(0,false)).toBe(2);
    expect(radarBatchCapacity(5,true)).toBe(2);
    expect(radarBatchCapacity(9,true)).toBe(2);
    expect(radarBatchCapacity(10,true)).toBe(2);
    expect(radarBatchCapacity(11,true)).toBe(1);
    expect(radarBatchCapacity(12,true)).toBe(0);
    expect(radarBatchCapacity(12,false)).toBe(2);
  });
  it("shows saved cards two at a time without losing or duplicating them",()=>{
    const cards=["a","b","c","d","e"];
    const first=radarPage(cards,2);
    expect(first).toEqual({items:["a","b"],nextCount:2});
    const second=radarPage(cards,2+first.nextCount);
    expect(second).toEqual({items:["a","b","c","d"],nextCount:1});
    expect(radarPage(cards,4+second.nextCount)).toEqual({items:cards,nextCount:0});
    expect(radarPage([],2)).toEqual({items:[],nextCount:0});
  });
  it("does not change a single-place YES/NO verdict into a two-place A/B game",()=>{
    const game="Order se pehle follower YES aur tum NO lock karo. Teen secret YES/NO votes kholo; majority jis prediction se match kare woh jeetega.";
    expect(summarizePlayableGame(game)).toMatch(/2 tasters yahan dobara aayenge.*Follower YES, creator NO.*majority/);
    expect(summarizePlayableGame(game)).not.toMatch(/Dono food picks|A\/B/);
    expect(summarizePlayableGame("Teen consenting tasters ko labelled A/B portions do. 2-of-3 majority jis spot ko mile uska player jeetega.")).toMatch(/A\/B/);
  });
  it("does not let a city name bypass measured radius",()=>{
    const venue={location:"A spot, Thane West",distanceKm:9,locationScope:"start" as const};
    expect(withinRadarRadius(venue,"Thane",5)).toBe(false);
    expect(withinRadarRadius(venue,"Thane",12)).toBe(true);
    expect(withinRadarRadius({...venue,distanceKm:undefined},"Thane",5)).toBe(true);
  });
});
