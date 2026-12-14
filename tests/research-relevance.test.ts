import {describe,expect,it} from "vitest";
import {researchTitleMatchesDNA} from "@/research/query-plan";
import {filterDNAResearch} from "@/domain/research-relevance";
import type {DNAResearch,ResearchVideo} from "@/domain/channel-intelligence";
import {testDNA} from "./fixtures/crew-plan";
const own=`UC${"o".repeat(22)}`,other=`UC${"a".repeat(22)}`,stamp="2026-10-30T00:00:00.000Z";
const video=(id:string,title:string,creatorId=other):ResearchVideo=>({id,title,creatorId,creator:"Fictional",publishedAt:stamp,capturedAt:stamp,views:0,followers:null,durationSeconds:30,query:"food challenge"});
describe("niche relevance of search metadata",()=>{
  it("retains real food topics and rejects popular unrelated search fallback titles",()=>{
    for(const title of ["Thane food challenge","Only at ₹49 WAFFLES","मिसळ पाव challenge","Badam milk poured over bun maska"])expect(researchTitleMatchesDNA(testDNA,title),title).toBe(true);
    for(const title of ["No glue paper gift box DIY","Diwali Rocket Patakhe","Indian bike driving cheat code","HE ATE THEM IN REAL LIFE #roblox #steak","My foodgaming channel"])expect(researchTitleMatchesDNA(testDNA,title),title).toBe(false);
  });
  it("uses the actual channel topic for non-food channels",()=>{
    const dna={...testDNA,niche:"Software developer tools",promise:"Useful software",contentFormat:"Software demos",episodeFlow:"Show a tool",pillars:["Coding demos"]};
    expect(researchTitleMatchesDNA(dna,"Debugging a software API")).toBe(true);expect(researchTitleMatchesDNA(dna,"Thane food challenge")).toBe(false);
  });
  it("removes already-cached topic drift and own uploads without rewriting history or capture times",()=>{
    const source:DNAResearch={channelId:"00000000-0000-4000-8000-000000000001",dnaUpdatedAt:stamp,capturedAt:stamp,queries:["food challenge"],videos:[video("AAAAAAAAAAA","Thane street food"),video("BBBBBBBBBBB","Food game",own),video("CCCCCCCCCCC","Rocket patakhe")],comparisons:[video("DDDDDDDDDDD","Previous local episode"),video("EEEEEEEEEEE","Old own episode",own)],warnings:[]};
    const result=filterDNAResearch(source,testDNA,own);expect(result.videos.map(row=>row.id)).toEqual(["AAAAAAAAAAA"]);expect(result.comparisons.map(row=>row.id)).toEqual(["DDDDDDDDDDD"]);expect(result.capturedAt).toBe(stamp);expect(source.videos).toHaveLength(3);expect(result.warnings.join(" ")).toContain("2 search matches excluded");expect(filterDNAResearch(result,testDNA,own)).toEqual(result);
  });
});
