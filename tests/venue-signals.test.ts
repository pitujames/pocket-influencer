import { describe, expect, it } from "vitest";
import type { SourceEvidence } from "@/domain/contracts";
import { rankVenueSignals } from "@/radar/venue-signals";

const place: SourceEvidence = {
  id: "place-1",
  platform: "google_places",
  url: "https://maps.google.com/example",
  title: "Mast Punjab · Shop 4, Ghodbunder Road, Kasarvadavali, Thane West, Maharashtra 400615, India",
  capturedAt: new Date().toISOString(),
  status: "live",
  signalType: "local_opportunity",
  excerpt: "Punjabi restaurant · 4.5★ · 1,284 reviews",
};

describe("venue signal ranking", () => {
  it("treats one high-velocity video as rising, not proof the whole venue is viral", () => {
    const youtube: SourceEvidence = {
      id: "youtube-1",
      platform: "youtube",
      url: "https://youtube.com/watch?v=venue",
      title: "Mast Punjab Thane food challenge",
      capturedAt: new Date().toISOString(),
      status: "live",
      signalType: "public_trend",
      excerpt: "92,000 views · 4,200 views/day",
    };
    const [signal] = rankVenueSignals([place, youtube]);
    expect(signal.status).toBe("rising_local");
    expect(signal.location).toBe("Mast Punjab, Kasarvadavali, Thane West");
    expect(signal.sourceIds).toEqual(["place-1", "youtube-1"]);
    expect(signal.reason).toMatch(/Recent high-view YouTube mention.*Google Places/i);
    const reddit:SourceEvidence={id:"reddit-1",platform:"reddit",url:"https://reddit.com/r/thane/example",title:"Mast Punjab Thane worth trying?",capturedAt:new Date().toISOString(),status:"live",signalType:"community_question"};
    expect(rankVenueSignals([place,youtube,reddit])[0].status).toBe("rising_local");
    expect(rankVenueSignals([place,youtube,{...reddit,signalType:"public_trend"}])[0].status).toBe("viral_now");
  });

  it("keeps a highly reviewed place honest when no recent buzz corroborates it", () => {
    const [signal] = rankVenueSignals([place]);
    expect(signal.status).toBe("popular_spot");
    expect(signal.reason).toMatch(/recent growth proof abhi nahi/i);
  });

  it("keeps old mentions and audience questions as context, never recent buzz",()=>{
    const old:SourceEvidence={id:"old",platform:"youtube",url:"https://youtube.com/watch?v=old",title:"Mast Punjab Thane",capturedAt:new Date(Date.now()-90*86_400_000).toISOString(),status:"live",signalType:"public_trend",excerpt:"500,000 views · 5,000 views/day"};
    const question:SourceEvidence={...old,id:"question",capturedAt:new Date().toISOString(),signalType:"community_question",title:"Audience asks: Mast Punjab worth trying?"};
    const [signal]=rankVenueSignals([place,old,question]);
    expect(signal.status).toBe("popular_spot");
    expect(signal.reason).not.toMatch(/recent.*mention|viral/i);
    expect(signal.sourceIds).toEqual(["place-1","old","question"]);
  });

  it("accepts an explicitly resolved public source without relying on fuzzy names",()=>{
    const publicSignal:SourceEvidence={id:"public-1",platform:"youtube",url:"https://youtube.com/watch?v=other-title",title:"Best unlimited meal challenge near me",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"8,000 views"};
    const linkedPlace={...place,excerpt:`${place.excerpt} · Corroborates source: public-1`};
    const [signal]=rankVenueSignals([linkedPlace,publicSignal]);
    expect(signal.status).toBe("rising_local");
    expect(signal.sourceIds).toEqual(["place-1","public-1"]);
  });

  it("does not confuse a generic food hashtag with the exact venue",()=>{
    const unrelated:SourceEvidence={id:"unrelated-1",platform:"youtube",url:"https://youtube.com/watch?v=ladu",title:"Mumbai's legendary Ladu Samrat #vadapav #food",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"90,000 views · 4,000 views/day"};
    const [signal]=rankVenueSignals([place,unrelated]);
    expect(signal.status).toBe("popular_spot");
    expect(signal.sourceIds).toEqual(["place-1"]);
  });

  it("requires the distinctive brand token instead of generic cuisine words",()=>{
    const luckyPlace:SourceEvidence={...place,id:"lucky-place",title:"Lucky Restaurant Thane - Best Chicken Biryani in Thane · Samata Nagar, Thane West",excerpt:"North Indian restaurant · 4.4★ · 1,872 reviews"};
    const genericBiryani:SourceEvidence={id:"biryani-video",platform:"youtube",url:"https://youtube.com/watch?v=biryani",title:"Best chicken biryani in Thane food challenge",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"150,000 views · 5,000 views/day"};
    const [signal]=rankVenueSignals([luckyPlace,genericBiryani]);
    expect(signal.status).toBe("popular_spot");
    expect(signal.sourceIds).toEqual(["lucky-place"]);
  });

  it("keeps the start market ahead of stronger but farther listings",()=>{
    const local:SourceEvidence={...place,id:"local",distanceKm:2,locationScope:"start",excerpt:"Punjabi restaurant · 4.2★ · 350 reviews"};
    const farther:SourceEvidence={...place,id:"farther",title:"Huge Food House · Mulund West, Mumbai",distanceKm:9,locationScope:"nearby",excerpt:"Restaurant · 4.9★ · 12,000 reviews"};
    const ranked=rankVenueSignals([farther,local]);
    expect(ranked.map(signal=>signal.placeSourceId)).toEqual(["local","farther"]);
    expect(ranked[0]).toMatchObject({distanceKm:2,locationScope:"start"});
  });
  it("shortens SEO names and keeps the actual neighbourhood instead of a building fragment",()=>{
    const noisy={...place,title:"Lucky Restaurant Thane - Best Chicken Biryani in Thane - North Indian and Mughlai Food · Korum Mall, Samata Nagar, Thane West"};
    expect(rankVenueSignals([noisy])[0].location).toBe("Lucky Restaurant Thane, Samata Nagar, Thane West");
    const address={...place,title:"De Aura - Global Dining and Bar · Kaytecco Inds, Majiwada, Thane, Maharashtra"};
    expect(rankVenueSignals([address])[0].location).toBe("De Aura, Majiwada, Thane");
  });
});

