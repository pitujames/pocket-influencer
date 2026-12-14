import { describe,expect,it } from "vitest";
import { channelDNAError,channelDNASchema,splitList } from "../src/domain/channel-dna";

describe("Channel DNA form helpers",()=>{
  it("accepts comma, semicolon and new-line lists without duplicates",()=>{
    expect(splitList("Food challenges; Local finds\nFriend games, Food challenges")).toEqual(["Food challenges","Local finds","Friend games"]);
  });
  it("never exposes raw schema wording for pillars",()=>{
    expect(channelDNAError(["pillars"],"Too small: expected array to have >=3 items")).toBe("Add at least 3 content pillars (maximum 5).");
  });
  it("hides unknown raw validation internals",()=>{
    expect(channelDNAError(["mystery"],"Invalid_type received undefined")).toBe("Check the highlighted Channel DNA fields.");
  });
  it("requires the repeatable format contract",()=>{
    const result=channelDNASchema.safeParse({channelName:"Taste & Dare",contentFormat:"A people-led food game show",niche:"Local food challenges",audience:"Young local food lovers",languages:["Hinglish"],baseLocation:"Thane",regions:["Thane"],episodeFlow:"A real person chooses a favourite place, we play a game, the winner eats and loser pays.",nonNegotiables:["real participant","clear payoff"],tone:["funny"],pillars:["friends","followers","random people"],promise:"Real games and reactions in every episode",avoid:["generic reviews"],resources:{camera:"Phone",teamSize:3,editingLevel:"beginner"}});
    expect(result.success).toBe(true);
  });
  it("keeps competitors and inspirations optional but caps each list at five",()=>{
    const base={channelName:"Taste & Dare",contentFormat:"A people-led food game show",niche:"Local food challenges",audience:"Young local food lovers",languages:["Hinglish"],baseLocation:"Thane",regions:["Thane"],episodeFlow:"A real person chooses a favourite place, we play a game, the winner eats and loser pays.",nonNegotiables:["real participant","clear payoff"],tone:["funny"],pillars:["friends","followers","random people"],promise:"Real games and reactions in every episode",avoid:["generic reviews"],resources:{camera:"Phone",teamSize:3,editingLevel:"beginner" as const}};
    expect(channelDNASchema.safeParse({...base,directCompetitors:["A","B","C","D","E"],formatInspirations:["One","Two","Three","Four","Five"]}).success).toBe(false);
    expect(channelDNASchema.safeParse({...base,directCompetitors:["AA","BB","CC","DD","EE"],formatInspirations:["One","Two","Three","Four","Five"]}).success).toBe(true);
    expect(channelDNASchema.safeParse({...base,directCompetitors:["AA","BB","CC","DD","EE","FF"]}).success).toBe(false);
    expect(channelDNASchema.safeParse({...base,formatInspirations:["One","Two","Three","Four","Five","Six"]}).success).toBe(false);
  });
});
