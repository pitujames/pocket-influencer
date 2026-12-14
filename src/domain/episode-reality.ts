import type {ChannelDNA,MasterPlan} from "./contracts";

export function rupeeAmounts(text:string){
  return [...text.matchAll(/(?:₹|\brs\.?\s*|\binr\s*)([\d,]+)|\b([\d,]+)\s*(?:rupees|rupaye|rs\b)/gi)].map(match=>(match[1]??match[2]).replaceAll(",",""));
}
export function inspectEpisodeReality(plan:MasterPlan,idea:string,dna:ChannelDNA){
  const issues:string[]=[];
  const supported=new Set(rupeeAmounts(idea));
  if(rupeeAmounts(JSON.stringify(plan)).some(amount=>!supported.has(amount)))issues.push("Do not invent a rupee amount or force a DNA example budget into this episode. Use actual pre-agreed order/bill unless the raw idea states a specific amount.");
  const challenge=/challenge|game|winner|loser/i.test(`${dna.contentFormat} ${idea}`);
  const spoken=plan.script.map(beat=>beat.dialogue).join(" ");
  if(challenge&&/\b(?:fair food game|original food game|contextual food challenge)\b/i.test(spoken))issues.push("Replace the placeholder food game with exact executable actions: what each player does, equal attempts, objective scoring, tie-break and proportionate bill. Saying fair/original game is not a game design.");
  if(challenge&&/score (?:barabar|equal) hai|dono ka score same hai/i.test(spoken)&&!/score (?:barabar|equal) hai|dono ka score same hai/i.test(idea))issues.push("A tied score is not known before shooting. Write a conditional tie branch, not a fabricated result.");
  if(plan.script[0]?.dialogue!==plan.selectedHook)issues.push("The first spoken beat must use the selected hook, not an unrelated introduction.");
  if(plan.timing&&[plan.timing.shootBy,plan.timing.publishBy,plan.timing.recommendedPublishAt].some(value=>Date.parse(value)<=Date.now()))issues.push("New production timing must be in the future, never invented past dates. Base estimates on the current date and label uncertainty.");
  return issues;
}
