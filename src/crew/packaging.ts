import "server-only";
import {withStructuredRepair} from "@/ai/structured-repair";
import {requestSignal} from "@/ai/request-signal";
import {generateObject} from "ai";
import {z} from "zod";
import {createUserModel} from "@/ai/model";
import type {AIProviderId} from "@/ai/providers";
import type {ChannelDNA,MasterPlan} from "@/domain/contracts";
import {masterPlanSchema,growthLayerSchema} from "@/domain/plan-schema";
import {inspectPlanQuality,inspectPackagingQuality,inspectGrowthLayerQuality} from "@/domain/plan-quality";
import {packagingEditorialRules} from "@/domain/packaging-editorial";
import {creativeBriefSchema,editorialReviewSchema,inspectAudienceCopy,inspectBrief,reviewIssues,editorialBlockers} from "@/domain/packaging-review";
import {inspectEpisodeReality} from "@/domain/episode-reality";
import {audienceStrategySchema,audienceStrategyRules} from "@/domain/audience-strategy";
const packagingUpgradeSchema=z.object({titleOptions:masterPlanSchema.shape.titleOptions,selectedTitle:masterPlanSchema.shape.selectedTitle,hookOptions:masterPlanSchema.shape.hookOptions,selectedHook:masterPlanSchema.shape.selectedHook,packages:masterPlanSchema.shape.packages,seo:growthLayerSchema.shape.seo,audienceStrategy:audienceStrategySchema.optional().describe(audienceStrategyRules)});
const storyRepairSchema=packagingUpgradeSchema.extend({script:masterPlanSchema.shape.script,promise:masterPlanSchema.shape.promise});
export async function buildNativePackaging({provider,key,modelName,dna,idea,current,nextId,deadline,signal,allowStoryRepair=false}:{provider:AIProviderId;key:string;modelName:string;dna:ChannelDNA;idea:string;current:MasterPlan;nextId:string;deadline:Date|null;signal?:AbortSignal;allowStoryRepair?:boolean}){
  const model=createUserModel(provider,key,modelName);
  let brief: z.infer<typeof creativeBriefSchema>;
  try {
    const result=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:requestSignal(25_000,signal),model,schema:creativeBriefSchema,system:packagingEditorialRules,prompt:repair+`\nYou are the senior creative director and factual researcher. Build a compact creative brief from this raw idea and Channel DNA ONLY. Facts require exact verbatim sourceQuote substrings from RAW IDEA; a quote anchors a fact but does not justify additional inference. Mark absent names, food, prices, token rules, results and punishments unknown. Develop 3–5 genuinely distinct, truthful curiosity angles, choose the strongest index and explain why it fits the creator/audience. Give six distinct platform directions, not six synonyms. Hindi/Hinglish/Marathi DNA must govern all copy, even YouTube and Pinterest. Do not invent facts to make an angle exciting. RAW IDEA:${idea}\nDNA:${JSON.stringify(dna)}`}));
    brief=result.object;
    if(inspectBrief(brief,idea).length)return null;
  } catch(error) { console.error("Creative brief failed",{error:error instanceof Error?error.name:"unknown"});return null; }
  let issues:string[]=[];
  let reviewable:MasterPlan|null=null;
  for(let attempt=0;attempt<2;attempt+=1){
    try{
      const repairRule=allowStoryRepair?`STORY REPAIR IS REQUIRED: Return script and promise too. This is an unfilmed AI draft. Remove unsupported assumed winners, losses, reactions, collapsed props, amounts and payments from dialogue AND visual cues. Use clearly conditional win/loss branches or instructions to capture the actual result. Keep the selected participant, place, exact game mechanics, beat count and time labels unchanged. Preserve this exact engagement line in the script: ${current.engagement?.scriptLine??""}. Do not claim the creator or guest won until the raw idea confirms it.`:"Preserve the creator's saved script and promise; only update packaging. Never treat a planned conditional outcome as a confirmed filmed result.";
      const result=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:requestSignal(40_000,signal),system:packagingEditorialRules,model:createUserModel(provider,key,modelName),schema:allowStoryRepair?storyRepairSchema:packagingUpgradeSchema,prompt:repair+`\nFACT-ANCHORED CREATIVE BRIEF (use its selected angle and platform directions; unknown details must be omitted):${JSON.stringify(brief)}\nWrite like a senior creative director personally pitching this creator, not a keyword template. Reject literal translation and vague hype.\nAct as CreatorCrew's coordinated high-CTR Packaging Team: title strategist, hook writer, SEO lead and six platform leads. Return the final polished package, not analysis. Preserve confirmed facts, selected mechanics, shoot instructions and engagement intent. ${repairRule}\nCHANNEL DNA:${JSON.stringify(dna)}\nRAW IDEA:${idea}\nCURRENT PLAN:${JSON.stringify(current)}\nRULES:\n- Use the creator's preferred language; use natural Hinglish when DNA requests it.\n- Create 3–5 master title and hook options. The recommended title needs a truthful curiosity gap, immediate concrete stake and exactly one relevant emoji—never fake clickbait.\n- The hook must open the existing story naturally; title, hook and payoff must match.\n- Return exactly six native packages: youtube, instagram, facebook, threads, pinterest and snapchat; never TikTok. Every title, hook, caption, description, keyword set, hashtag set and CTA must be meaningfully platform-specific.\n- YouTube: searchable high-CTR title under 100 characters and detailed useful description.\n- Instagram: short curiosity-led Reel copy, relevant emoji and comment CTA.\n- Facebook: context-rich shareable headline and description.\n- Threads: conversational opener/question; do not force a formal title.\n- Pinterest: keyword-heavy discovery title and description.\n- Snapchat: instant-curiosity headline under 70 characters.\n- Each platform needs at least three relevant keywords and two focused hashtags. Avoid stuffing.\n- SEO must separate discovery, context, channel-brand and repeatable-series terms. Use channel identity naturally, never force it into every title.\n- Set sourceArtifactId to exactly "${nextId}" in every package.\n${issues.length?`INTERNAL QUALITY REVIEW — silently correct all of these before returning: ${issues.join(" ")}`:""}`}));
      const repaired=allowStoryRepair?storyRepairSchema.parse(result.object):null;
      const script=(repaired?.script??current.script).map((beat,index)=>index===0?{...beat,dialogue:result.object.selectedHook}:beat);
      const candidate:MasterPlan={...current,...result.object,promise:repaired?.promise??current.promise,crew:undefined,reviewWarnings:undefined,script,packages:result.object.packages.map(item=>({...item,sourceArtifactId:nextId}))};
      const blockers=[...inspectPlanQuality(candidate),...inspectGrowthLayerQuality(candidate,deadline),...inspectEpisodeReality(candidate,idea,dna)];
      if(current.audienceStrategy&&!result.object.audienceStrategy)blockers.push("Return updated audienceStrategy reasoning aligned to the final hook and story; do not retain stale reasoning.");
      if(repaired&&(script.length!==current.script.length||script.some((beat,index)=>beat.time!==current.script[index]?.time)))blockers.push("Story repair must preserve the selected beat count and time labels.");
      for(const item of candidate.packages){
        if(item.platform==="snapchat"&&item.title.length>70)blockers.push("Snapchat headline exceeds 70 characters.");
        if(item.platform==="threads"&&`${item.caption}\n${item.hashtags.map(tag=>`#${tag.replace(/^#/,"")}`).join(" ")}`.length>500)blockers.push("Threads caption and hashtags exceed 500 characters.");
      }
      const styleNotes=[...inspectPackagingQuality(candidate),...inspectAudienceCopy(candidate,dna)];
      issues=[...blockers,...styleNotes];
      if(blockers.length)continue;
      const review=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:requestSignal(25_000,signal),model,schema:editorialReviewSchema,system:packagingEditorialRules,prompt:repair+`\nYou are an independent senior editor, NOT the writer. Critique the actual copy field-by-field against RAW IDEA and DNA. Existing script is context, NOT evidence for invented facts. Flag every unsupported name, colour-food mapping, amount, punishment or result. Check every audience-facing field for DNA language, unnatural translation, spoiler hooks, generic keyword-list titles, repeated captions/descriptions, misleading Pinterest guide promises, and story/payoff alignment. Score specificity, naturalVoice, curiosity and platformFit from 1–5: 4 means publishable professional copy; 5 exceptional; basic descriptive/template copy is at most 2. Do not approve merely because schema is complete, emoji exists or strings differ. Revision notes must identify field and concrete correction. Return empty revisions only if ready to publish. RAW IDEA:${idea}\nDNA:${JSON.stringify(dna)}\nFACT-ANCHORED BRIEF:${JSON.stringify(brief)}\nDRAFT:${JSON.stringify(candidate)}`}));
      issues=[...new Set([...styleNotes,...reviewIssues(review.object)])];
      if(!issues.length)return candidate;
      // Do not discard a complete, fact-reviewed plan just for editorial polish.
      // It remains unapproved and visibly carries the outstanding review notes.
      if(!editorialBlockers(review.object).length)reviewable={...candidate,reviewWarnings:issues.slice(0,60)};
    }catch(error){console.error("Plan packaging attempt failed",{attempt:error instanceof Error?error.name:"unknown"});}
  }
  console.error("Plan packaging quality exhausted",issues);
  return reviewable;
}
