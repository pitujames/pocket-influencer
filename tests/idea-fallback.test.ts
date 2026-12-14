import {describe,expect,it} from "vitest";
import type {ChannelDNA} from "@/domain/contracts";
import {buildContextDirections,hasStatedStoryResult} from "@/radar/idea-fallback";

const dna:ChannelDNA={channelName:"Taste & Dare",contentFormat:"People-led food challenge game show",niche:"Local food challenges",audience:"Young food lovers",languages:["Hinglish"],baseLocation:"Thane",regions:["Thane"],episodeFlow:"Person chooses a place, game, winner eats, loser pays",nonNegotiables:["exact game"],tone:["funny"],pillars:["friends"],promise:"Real challenge",avoid:["dangerous eating"],resources:{camera:"Phone",teamSize:3,editingLevel:"beginner"}};

describe("Idea Lab local fallback",()=>{
  it("keeps the supplied place/person and returns three distinct exact games",()=>{
    const result=buildContextDirections("Main Mast Punjab aaya hoon. Yahan ek random person mila hai.",dna);
    expect(result).toHaveLength(3);
    expect(result.every(item=>item.location==="Mast Punjab"&&/random person/i.test(item.participant))).toBe(true);
    expect(result.map(item=>item.game).join(" ")).not.toMatch(/stone-paper|rock-paper/i);
    expect(new Set(result.map(item=>item.idea)).size).toBe(3);
  });
  it("preserves an already-stated loss instead of inventing a win",()=>{
    const seed="Poore din kuch nahi khaya; unlimited food challenge jeetne wale the par haar gaye aur abhi bhi bhooka hoon.";
    expect(hasStatedStoryResult(seed)).toBe(true);
    const result=buildContextDirections(seed,dna);
    expect(result).toHaveLength(3);
    expect(result.every(item=>/haar|loss/i.test(`${item.idea} ${item.hook} ${item.payoff}`))).toBe(true);
  });
});
