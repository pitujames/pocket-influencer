import { z } from "zod";
import { CONTENT_PLATFORMS } from "./platforms";
import type { ChannelDNA, MasterPlan } from "./contracts";
import { rupeeAmounts } from "./episode-reality";
const text = z.string().trim().min(5).max(900);
export const strategistSchema = z.object({
  audiencePromise: text, whyWatch: text, growthFocus: text,
  thumbnail: z.object({ frame: text, text: z.string().max(60), curiosity: text }),
  experiment: z.object({ hypothesis: text, change: text, measure: text, comparison: text }),
});
export const directorSchema = z.object({
  beforeShoot: z.array(text).min(2).max(5),
  beats: z.array(z.object({ beat: z.number().int().min(0), action: text, camera: text, audio: text })).min(4).max(24), backup: text,
});
export const editorSchema = z.object({
  beats: z.array(z.object({ beat: z.number().int().min(0), keep: text, cut: text, sound: text, screenText: z.string().max(150), attentionRisk: text })).min(4).max(24),
  finalChecks: z.array(text).min(3).max(6),
});
export const managerSchema = z.object({
  nextMove: text,
  checkpoints: z.array(z.object({ owner: z.enum(["creator", "director", "editor", "seo", "community"]), action: text, doneWhen: text })).min(4).max(7),
  distribution: z.array(z.object({ platform: z.enum(CONTENT_PLATFORMS), format: z.enum(["video", "short", "reel", "story", "post", "pin"]), purpose: text, cut: text, when: text, timingBasis: z.enum(["audience_data", "experiment"]) })).min(6).max(10),
  afterPublish: z.array(text).min(2).max(5),
});
export const crewSchema = z.object({ strategy: strategistSchema, director: directorSchema, editor: editorSchema, manager: managerSchema, learnedFrom: z.array(z.string().uuid()).max(12) });
// Timing is represented as an offset, not unconstrained prose that can invent
// "peak hours". The app renders an explicitly relative recommendation.
export const managerGenerationSchema=managerSchema.extend({distribution:z.array(
  managerSchema.shape.distribution.element.omit({when:true}).extend({
    releaseOffsetMinutes:z.number().int().min(-10080).max(10080).describe("Minutes relative to creator-confirmed main release: negative before, zero at release, positive after. Not audience peak data or a queued job."),
  })
).min(6).max(10)});
export function materializeManager(value:z.infer<typeof managerGenerationSchema>,language:string){
  const local=/hinglish|hindi/i.test(language);
  return {...value,distribution:value.distribution.map(({releaseOffsetMinutes,...item})=>{
    const amount=Math.abs(releaseOffsetMinutes),unit=amount%60===0?amount/60:amount;
    const when=amount===0?(local?"Main release ke saath":"At main release"):
      local?`Main release se ${unit} ${amount%60===0?"ghante":"minute"} ${releaseOffsetMinutes<0?"pehle":"baad"}`:
      `${unit} ${amount%60===0?"hours":"minutes"} ${releaseOffsetMinutes<0?"before":"after"} main release`;
    return {...item,when};
  })};
}
export type CrewPlan = z.infer<typeof crewSchema>;
export function inspectCrewGrounding(crew:CrewPlan,context:{idea:string;dna:ChannelDNA;hasHistory:boolean}){
  const issues:Array<{role:"strategy"|"director"|"editor"|"manager";correction:string}>=[];
  const supported=new Set(rupeeAmounts(context.idea));
  const localVoice=/hinglish|hindi/i.test(context.dna.languages[0]??"");
  const marker=/[\u0900-\u097f]|\b(ka|ki|ke|hai|hain|hon|sare|karo|rakho|dikhao|lo|do|hoga|hogi|kya|kaun|tum|tera|apna|apne|khana|batao|bharega|bhai|dost|aaj|yeh?|nahi|toh|aur|mein|hum|pehle|baad|se|par|ko|mat|liye|jab|koi|bhi|jaisi|saare|ho|jaye|jayein|karke|tak|lana|pahunchana|nakli|karna|kar|rakhna|dena|lena|dikhana|jo|jise|jiski|jiska|dikhaye|dikhe|banaye|banega|bhare)\b/i;
  const leaves=(value:unknown,path=""):Array<{path:string;text:string}>=>typeof value==="string"?[{path,text:value}]:Array.isArray(value)?value.flatMap((item,index)=>leaves(item,`${path}[${index}]`)):value&&typeof value==="object"?Object.entries(value).flatMap(([key,item])=>leaves(item,`${path}.${key}`)):[];
  for(const role of ["strategy","director","editor","manager"] as const){
    if(rupeeAmounts(JSON.stringify(crew[role])).some(amount=>!supported.has(amount)))issues.push({role,correction:`${role}: remove unsupported rupee amounts; use actual pre-agreed order/bill, not a DNA example budget.`});
    const untranslated=leaves(crew[role],role).filter(({text})=>text.trim().split(/\s+/).length>=6&&!marker.test(text));
    if(localVoice&&untranslated.length)issues.push({role,correction:`Rewrite these exact fields in natural Roman Hindi/Hinglish, preserving their meaning: ${untranslated.map(item=>`${item.path}="${item.text}"`).join("; ")}`});
  }
  if(!context.hasHistory&&!/baseline.*(?:pehle|bana|collect|record|nahi|nahin)|(?:pehle|first|no|without|collect).*baseline/i.test(JSON.stringify(crew.strategy.experiment)))issues.push({role:"strategy",correction:"experiment.comparison: no performance history exists. Explicitly collect the baseline FIRST, then compare a later similar-duration episode on the same platform at equal elapsed time; never assume a previous baseline."});
  if(crew.manager.distribution.some(item=>!/(?:release|publish|main|launch|drop|pehle|baad)/i.test(item.when)))issues.push({role:"manager",correction:"distribution.when: use relative main-release offsets, e.g. main release se 2 ghante pehle; no unsupported fixed day/hour or audience peak."});
  return issues;
}
export function inspectCrew(crew: CrewPlan, plan: Pick<MasterPlan, "script">) {
  const issues: string[] = [];
  for (const [role, beats] of [["Director", crew.director.beats], ["Editor", crew.editor.beats]] as const) {
    const indices = new Set(beats.map(item => item.beat));
    if (indices.size !== plan.script.length || beats.length !== indices.size || [...indices].some(index => index >= plan.script.length)) issues.push(`${role} must cover every script beat exactly once using zero-based indices.`);
  }
  if (CONTENT_PLATFORMS.some(platform => !crew.manager.distribution.some(item => item.platform === platform))) issues.push("Every publishing platform needs a distribution decision.");
  const formats: Record<string, string[]> = { youtube: ["video", "short", "post"], instagram: ["reel", "story", "post"], facebook: ["video", "reel", "story", "post"], threads: ["post"], pinterest: ["pin"], snapchat: ["story", "short"] };
  if (crew.manager.distribution.some(item => !formats[item.platform].includes(item.format))) issues.push("Use a format that exists on that platform.");
  if (crew.manager.distribution.some(item => item.timingBasis === "audience_data")) issues.push("No audience-online heatmap supplied: label timing as an experiment.");
  if (/guaranteed (?:viral|growth|reach)|algorithm hack|guaranteed algorithm/i.test(JSON.stringify(crew))) issues.push("Do not promise algorithm outcomes.");
  return issues;
}
