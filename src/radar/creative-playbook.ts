/** In-context commissioning guidance, not fine-tuning or a claim of virality. */
import {engagementFirstRules} from "@/domain/engagement-writing";

export const CREATIVE_PLAYBOOK=`${engagementFirstRules}
CREATOR-FIRST COMMISSIONING PLAYBOOK
Start from the audience experience, not a game catalogue or a restaurant list.
1. PERSON: use a supplied real relationship/advantage, or explicitly propose one to confirm. Never invent a guest's personality, nomination, consent or past behaviour as a fact.
2. PROMISE: one sentence explains why THIS matchup matters before explaining rules. The viewer should be able to tell a friend what they are waiting to discover.
3. CHOICE: the participant makes a consequential, visible decision under a simple limitation. The decision and any reversal MUST already exist in the actual on-camera sequence, not just in promotional copy.
4. PROGRESSION: opening visual -> unresolved question -> a real choice that can change the situation -> an earned reveal. Do not script who wins, a fake comeback or a reaction. No artificial cliffhanger after the promised answer.
5. VALUE: specify a useful thing the footage will establish. Entertainment can be the main reason to watch; do not turn every episode into a tutorial or force food to be a quiz.
6. TRAVEL: name who would send this to whom and WHY the exact situation is relatable. Saving needs an actual reusable takeaway; otherwise explicitly say this is not a save-first premise. These are creative hypotheses, not platform algorithm weights or reach promises. Never force a save/share CTA.
7. SHOOT: phone-first, realistic people/props/access, one-sentence opening and complete rules. If it needs an invented menu, paid actor, cooperative staff or a complicated scoreboard to become interesting, rebuild it.

CALIBRATION, NOT TEMPLATES TO COPY:
- Weak: 'Old friend + famous chaat shop + highest card pays'. The venue/guest can be swapped; the main outcome is luck. Better direction: identify a REAL friend-specific habit or choice, then make that decision affect the episode. Do not assert an unconfirmed habit.
- Weak: 'Subscriber's favourite sandwich + calculator timer'. A location does not make a random timer a story. Keep a safe timer only if the current creator explicitly supplied it; improve its filming, not silently replace the brief.
- Weak: 'One veto changes everything' when the actual rules contain no veto. Attractive language cannot invent a mechanic. Reject the contradiction, even with high review scores.
- Weak: 'Funny reactions, viewers will save, guaranteed viral'. These name hoped-for outcomes, not filmable moments or useful value.
- Strong structure: '[confirmed/proposed person-specific advantage] meets [one constrained choice in the rules]; camera captures [observable reveal], while viewers get [specific honest takeaway]'. Design the actual episode; never output the bracket formula.

Before writing, privately compare at least four different HUMAN PREMISE engines (role reversal, commitment under uncertainty, negotiation with a real trade-off, or testing a voluntary claim). Pick only the strongest one or two that fit this DNA. These are thinking lenses, not compulsory games or extra outputs. A familiar fair mechanic with a strong human reason beats an opaque 'new' puzzle. One genuinely good idea beats two reskinned ones.
Review anchors: 1–3 = generic or unsafe; 4–5 = executable but interchangeable; 6–7 = promising but its reason to watch, payoff or feasibility is still unclear; 8–9 = specific, coherent, shootable, useful and honestly packaged. Do not award 8 simply because every JSON field is filled. 10 is exceptional, not the default.`;

export const STORY_ENGINE_INSTRUCTIONS=`Every shootBrief must include storyEngine with six short, creator-language fields:
firstFrame: the exact visible action/prop/relationship contrast that opens the film, not a logo or long introduction;
viewerQuestion: one unresolved episode-specific question, not just 'who pays';
decision: the real choice/middle turn already allowed by the game rules, not an added twist;
reveal: the visible moment that resolves the promise, conditional on what actually happens;
sendTo: one audience relationship and a concrete reason they might send THIS episode;
saveFor: a specific reusable detail to capture, or an honest 'not a save-first idea' explanation.
No new rule in storyEngine/hook/title that is absent from the game. No invented result, scripted reaction, reach guarantee or engagement-bait CTA.`;

export function reviewGroundedInEpisode(verdict:{blockingIssues:string[];decisionQuote:string;revealQuote:string},card:{game:string;watchFor?:string}){
  const normalize=(value:string)=>value.normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();
  const game=normalize(card.game),reveal=normalize(`${card.game} ${card.watchFor??""}`);
  return verdict.blockingIssues.length===0&&normalize(verdict.decisionQuote).length>=12&&normalize(verdict.revealQuote).length>=12&&game.includes(normalize(verdict.decisionQuote))&&reveal.includes(normalize(verdict.revealQuote));
}

export function sameCreativeEngine(a:{humanTension:string;storyEngine?:{decision:string;reveal:string}},b:{humanTension:string;storyEngine?:{decision:string;reveal:string}}){
  const stop=new Set("a an the and or to of in on at this that for with is are as be by from ka ki ke ko hai hain ek aur mein par se dono apna apni apne wala wali karein hoga hogi dost friend subscriber follower host creator guest player participant venue restaurant cafe spot".split(" "));
  const tokens=(value:typeof a)=>new Set(`${value.humanTension} ${value.storyEngine?.decision??""} ${value.storyEngine?.reveal??""}`.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(token=>token.length>2&&!stop.has(token))??[]);
  const left=tokens(a),right=tokens(b),shared=[...left].filter(token=>right.has(token)).length;
  // A conservative duplicate screen, not a claim to measure human originality.
  return shared>=8&&shared/new Set([...left,...right]).size>=.72;
}
