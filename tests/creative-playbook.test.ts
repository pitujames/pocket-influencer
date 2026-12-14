import {it,expect} from "vitest";
import {CREATIVE_PLAYBOOK,STORY_ENGINE_INSTRUCTIONS,reviewGroundedInEpisode,sameCreativeEngine} from "@/radar/creative-playbook";
import {vetoStoryEngine} from "./fixtures/idea-story";
it("calibrates the actual weak output without treating examples as a fixed game catalogue",()=>{
 expect(CREATIVE_PLAYBOOK).toContain("highest card");expect(CREATIVE_PLAYBOOK).toContain("calculator timer");expect(CREATIVE_PLAYBOOK).toContain("NOT TEMPLATES TO COPY");expect(CREATIVE_PLAYBOOK).toContain("not platform algorithm weights");expect(STORY_ENGINE_INSTRUCTIONS).toContain("not a save-first idea");
});
it("rejects a reskin that only swaps people while allowing a genuinely different story engine",()=>{
 const a={humanTension:"Dost ki regular choice ko veto token se badalna uske confidence ka real test hai.",storyEngine:vetoStoryEngine};
 const b={humanTension:a.humanTension.replace("Dost","Subscriber"),storyEngine:{...vetoStoryEngine,decision:vetoStoryEngine.decision.replace("dono","friend")}};
 expect(sameCreativeEngine(a,b)).toBe(true);
 expect(sameCreativeEngine(a,{humanTension:"Participant apne usual catchphrase ke bina recommendation complete karne ki koshish karega.",storyEngine:{decision:"Equal turns mein forbidden word bachate hue same written questions ka jawab choose karna hai.",reveal:"Actual phone recording se banned word verify hoga, fair total points se result niklega."}})).toBe(false);
});
it("cannot approve from high scores alone, invented rationale quotes, or unresolved blockers",()=>{
 const card={game:"Dono apni final pick likhkar lock karein; sealed choice kholkar winner decide hoga.",watchFor:"Sealed final choice khulne par actual outcome pata chalega."};
 const verdict={blockingIssues:[],decisionQuote:"Dono apni final pick likhkar lock karein",revealQuote:"sealed choice kholkar winner decide hoga"};
 expect(reviewGroundedInEpisode(verdict,card)).toBe(true);
 expect(reviewGroundedInEpisode({...verdict,decisionQuote:"A choice not written in the game"},card)).toBe(false);
 expect(reviewGroundedInEpisode({...verdict,blockingIssues:["Unconfirmed winning method"]},card)).toBe(false);
 expect(reviewGroundedInEpisode({...verdict,revealQuote:"winner"},card)).toBe(false);
});
