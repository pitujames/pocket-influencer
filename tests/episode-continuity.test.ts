import {it,expect} from "vitest";
import {episodeContinuityPrompt,currentSituationContract,homeVenuesApplyToSituation} from "@/domain/episode-continuity";
it("distinguishes actually published history from trend proof and future facts",()=>{
 const prompt=episodeContinuityPrompt(Array.from({length:15},(_,i)=>({title:`Episode ${i}`,description:"a".repeat(2000)})));
 expect(prompt).toContain("NOT trend proof");expect(prompt).toContain("NEVER becomes a default");expect(prompt).not.toContain("Episode 12");expect(prompt).not.toContain("a".repeat(1101));
});
it("does not force Thane venues onto a current Punjab situation",()=>{expect(homeVenuesApplyToSituation("Punjab mein subscriber mila","Thane")).toBe(false);expect(homeVenuesApplyToSituation("Thane mein mela hunt","Thane")).toBe(true);expect(homeVenuesApplyToSituation(undefined,"Thane")).toBe(true);});
it("preserves current city and an existing hunt instead of bolting on a game",()=>{
 expect(currentSituationContract()).toBe("");const prompt=currentSituationContract("Punjab mein subscriber mila");
 expect(prompt).toContain("do NOT drag");expect(prompt).toContain("hunt may be the complete challenge");expect(prompt).toContain("Leave filmed outcome unknown");
});
