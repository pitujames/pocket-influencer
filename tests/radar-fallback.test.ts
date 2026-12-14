import { describe, expect, it } from "vitest";
import { buildRadarFallback } from "@/radar/radar-fallback";
import { inspectRadarPortfolio, gameFamily } from "@/radar/quality";
import { foodVenueKind } from "@/radar/venue-fit";
import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";

const dna: ChannelDNA = {
  channelName: "Taste & Dare",contentFormat:"People-led food challenge game show",niche:"Food challenges with real people",
  audience: "Young food lovers",languages: ["Hinglish", "Hindi", "Marathi"],regions: ["Thane"],baseLocation: "Thane",
  tone: ["playful"],pillars: ["Followers' favourite spot", "Friends' favourite spot", "Random people's favourite spot"],
  promise: "Real people, games and winner-eats loser-pays stakes",avoid: ["food waste"],
  directCompetitors:["Local Food Rival — YouTube @localrival"],
  formatInspirations:["BeardMeatsFood","First We Feast (Hot Ones)","Jubilee","The Sidemen","Funcho"],
  resources: { camera: "phone", teamSize: 2, editingLevel: "intermediate" },
};
const names=["Gajanan Vada Pav","Rajmata Vadapav","Mumbai Ladu Samrat","Mast Punjab","Lucky Restaurant","Preeti Sandwich","Sea Fire Salt","Tandoor House","Green Leaf Restaurant","Amritsari Kitchen","Kohinoor Cafe","Sonu Sandwich","Punjabi Dhaba","Royal Biryani"];
const evidence: SourceEvidence[] = names.map((name,index)=>({
  id:`place-${index}`,platform:"google_places",url:`https://example.com/${index}`,
  title:`${name} · Naupada, Thane West`,excerpt:`Restaurant · 4.5★ · ${1000-index*35} reviews`,
  capturedAt:new Date().toISOString(),status:"live",signalType:"local_opportunity",locationScope:"start",distanceKm:1+index*.2,
}));

describe("Taste & Dare Radar fallback",()=>{
  it("returns six real Thane places, six mechanics and no staff/₹500 filler",()=>{
    const cards=buildRadarFallback(dna,evidence);
    expect(cards).toHaveLength(6);
    expect(inspectRadarPortfolio(cards,dna,evidence)).toEqual([]);
    expect(new Set(cards.map(card=>gameFamily(card.game))).size).toBe(6);
    expect(new Set(cards.map(card=>card.venueSourceId)).size).toBe(6);
    expect(cards.every(card=>/thane/i.test(`${card.idea} ${card.location}`))).toBe(true);
    expect(cards.every(card=>!/₹500|staff.{0,30}(clue|judge|target)/i.test(`${card.idea} ${card.game} ${card.stake}`))).toBe(true);
    expect(cards.filter(card=>["single_snack","sweets"].includes(foodVenueKind(card.location))).length).toBeLessThanOrEqual(1);
  });
  it("load-more uses new venues and different game families",()=>{
    const first=buildRadarFallback(dna,evidence);
    const next=buildRadarFallback(dna,evidence,{offset:6,excludedVenueSourceIds:first.map(card=>card.venueSourceId)});
    expect(next.length).toBeGreaterThanOrEqual(3);
    expect(inspectRadarPortfolio(next,dna,evidence)).toEqual([]);
    expect(next.every(card=>!first.some(old=>old.venueSourceId===card.venueSourceId))).toBe(true);
    expect(next.map(card=>gameFamily(card.game)).filter(family=>first.some(old=>gameFamily(old.game)===family))).toEqual([]);
  });
  it("does not attach unrelated competitor or Wikipedia demand to a venue",()=>{
    const rival:SourceEvidence={id:"rival",platform:"youtube",url:"https://youtube.com/watch?v=rival",title:"Local Rival general biryani roundup",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"Matched: @localrival recent videos Thane"};
    const demand:SourceEvidence={id:"demand",platform:"wikipedia",url:"https://en.wikipedia.org/wiki/Vada_pav",title:"Vada pav",capturedAt:new Date().toISOString(),status:"live",signalType:"search_demand",excerpt:"Movement: +18%"};
    const cards=buildRadarFallback(dna,[...evidence,rival,demand]);
    expect(cards[0].sourceIds).not.toContain("demand");
    expect(cards[0].sourceIds).not.toContain("rival");
    expect(cards[0].whyNow).not.toMatch(/search volume|Wikipedia/);
  });
  it("does not invent extra named venues when evidence is thin",()=>{
    const cards=buildRadarFallback(dna,evidence.slice(0,3));
    expect(cards.length).toBeLessThan(6);
    expect(new Set(cards.map(card=>card.venueSourceId)).size).toBe(cards.length);
  });
  it("excludes the real same venue even when research assigns new evidence IDs",()=>{
    const first=buildRadarFallback(dna,evidence);
    const firstIds=new Set(first.flatMap(card=>card.sourceIds));
    const usedUrls=evidence.filter(item=>firstIds.has(item.id)).map(item=>item.url);
    const recollected=evidence.map(item=>({...item,id:`new-${item.id}`}));
    const next=buildRadarFallback(dna,recollected,{offset:6,excludedVenueKeys:usedUrls});
    expect(next.length).toBeGreaterThanOrEqual(3);
    expect(next.flatMap(card=>card.sourceIds).every(id=>!usedUrls.includes(recollected.find(item=>item.id===id)!.url))).toBe(true);
  });
});
