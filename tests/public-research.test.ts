import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import { googlePlacesSource, googleTrendsSource, redditSource, resolveVenueBuzzPlaces } from "@/research/public";

const originalEnv={...process.env};
afterEach(()=>{process.env={...originalEnv};vi.unstubAllGlobals()});

const dna:ChannelDNA={channelName:"Taste & Dare",niche:"Local food entertainment and bill-paying challenges",audience:"Thane viewers",languages:["Hinglish","Hindi"],regions:["Thane","Mumbai"],tone:["funny"],pillars:["Food challenge","People","Local discovery"],promise:"Useful entertaining food discoveries",avoid:["fake claims"],baseLocation:"Thane",resources:{camera:"phone",teamSize:2,editingLevel:"beginner"}};

describe("approval-ready public research sources",()=>{
  it("keeps pending providers honest until credentials are available",()=>{
    delete process.env.REDDIT_CLIENT_ID;delete process.env.REDDIT_CLIENT_SECRET;delete process.env.GOOGLE_TRENDS_API_KEY;
    expect(redditSource.health().status).toBe("pending_approval");
    expect(googleTrendsSource.health().status).toBe("pending_approval");
  });

  it("activates local discovery from any configured Google API key",()=>{
    process.env.GOOGLE_PLACES_API_KEY="test-key";
    expect(googlePlacesSource.health().status).toBe("available");
  });

  it("resolves a recent public venue mention to an exact English Places listing",async()=>{
    process.env.GOOGLE_PLACES_API_KEY="test-key";
    const source:SourceEvidence={id:"youtube-mast",platform:"youtube",url:"https://youtube.com/watch?v=mast",title:"Mast Punjab Thane unlimited food challenge",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"82,000 views · 3,100 views/day"};
    vi.stubGlobal("fetch",vi.fn(async (_input:string|URL|Request,init?:RequestInit)=>{
      const body=JSON.parse(String(init?.body)) as {languageCode?:string};
      expect(body.languageCode).toBe("en");
      return new Response(JSON.stringify({places:[{id:"mast-1",displayName:{text:"Mast Punjab"},formattedAddress:"Kasarvadavali, Thane West, Maharashtra",rating:4.4,userRatingCount:940,primaryTypeDisplayName:{text:"Punjabi restaurant"},googleMapsUri:"https://maps.google.com/mast"}]}),{status:200});
    }));

    const result=await resolveVenueBuzzPlaces(dna,[source]);

    expect(result).toHaveLength(1);
    expect(result[0].title).toMatch(/^Mast Punjab/);
    expect(result[0].excerpt).toContain("Corroborates source: youtube-mast");
  });
});
