import type {ShootBrief} from "@/domain/idea-quality";
import {commissionedShootBriefSchema} from "@/domain/idea-quality";
import {gameFamily} from "./quality";

type Pitch={idea:string;hook:string;game:string;watchFor?:string;shootBrief?:ShootBrief};
const timer=/stopwatch|calculator.{0,80}(?:timer|seconds?)|(?:10|ten|pachaas|50).{0,15}seconds?.{0,30}(?:stop|rok)|(?:stop|rokna).{0,40}(?:10|ten|pachaas|50).{0,15}seconds?/i;
const cards=/deck|taash|cards?|patte/i;
const lottery=/lottery|dice|die roll|bade cards?|bada card|highest card|higher card|(?:card|patta).{0,45}(?:draw|nikal)|(?:draw|nikal).{0,45}(?:card|patta)/i;
const detached=new Set(["no-laugh","paper-flick","tongue-twister","food-chain","observation-recall"]);

/** Bounded, deterministic rejection of defects actually seen in creator output.
 * The independent model review still judges novelty, context and usefulness.
 * Preserve a safe mechanic explicitly supplied in the creator's current setup.
 */
export function inspectShootWorthiness(pitch:Pitch,seedIdea?:string){
  const issues:string[]=[];
  if(!commissionedShootBriefSchema.safeParse(pitch.shootBrief).success)issues.push("Missing a specific human tension, viewer takeaway, story engine and three to five pre-shoot checks.");
  const packaging=[pitch.idea,pitch.hook,pitch.watchFor,pitch.shootBrief?.humanTension,pitch.shootBrief?.viewerTakeaway,...Object.values(pitch.shootBrief?.storyEngine??{})].filter(Boolean).join(" ");
  if(/\bveto\b/i.test(packaging)&&!/\bveto\b/i.test(pitch.game))issues.push("The hook or brief promises a veto that does not exist in the actual game rules.");
  if(/guaranteed.{0,20}(?:viral|reach|views)|pakka viral|100%.{0,20}viral/i.test(packaging))issues.push("A creative premise cannot guarantee platform reach or virality.");
  if(pitch.hook.trim().split(/\s+/).length>24||pitch.hook.length>140)issues.push("Opening hook is too long; use one spoken line, at most 24 words and 140 characters.");
  if(timer.test(pitch.game)&&!timer.test(seedIdea??""))issues.push("A random timer/calculator challenge is detachable from the person and food; rebuild the premise, not just its venue.");
  if(lottery.test(pitch.game)&&!(cards.test(seedIdea??"")||lottery.test(seedIdea??"")))issues.push("Drawing a lucky card or lottery is not a human choice; chance may settle a final tie, not carry the episode.");
  if(detached.has(gameFamily(pitch.game))&&gameFamily(seedIdea??"")!==gameFamily(pitch.game))issues.push("Detachable party game: changing the person or restaurant leaves the episode unchanged.");
  return issues;
}
