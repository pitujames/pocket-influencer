import { z } from "zod";
import type { ChannelDNA, MasterPlan } from "./contracts";
import { CONTENT_PLATFORMS } from "./platforms";

export const creativeBriefSchema = z.object({
  facts: z.array(z.object({ fact: z.string().min(3), sourceQuote: z.string().min(3) })).min(1).max(12),
  unknowns: z.array(z.string()).max(10),
  audienceLanguage: z.string().min(2),
  angles: z.array(z.object({ angle: z.string().min(5), tension: z.string().min(5), reason: z.string().min(8) })).min(3).max(5),
  selectedAngle: z.number().int().min(0).max(4),
  platformDirections: z.array(z.object({ platform: z.enum(CONTENT_PLATFORMS), direction: z.string().min(8) })).length(CONTENT_PLATFORMS.length),
});

export const editorialReviewSchema = z.object({
  factualErrors: z.array(z.string()).max(12).describe("Only actual unsupported factual claims. Each item must name the exact draft field, quote the unsupported claim, and explain which source contradicts it or why it is unconfirmed. Never put language/style feedback or general instructions here."),
  languageErrors: z.array(z.string()).max(12).describe("Language and natural-voice defects belong here, not factualErrors or promiseMismatches. Hinglish permits normal English technical terms and code-switching."),
  promiseMismatches: z.array(z.string()).max(12).describe("Only concrete story/payoff contradictions. Quote the conflicting draft field and the creator's actual rule or promise. Different native hook wording is allowed if its meaning agrees. Do not return generic instructions such as ensure alignment."),
  revisions: z.array(z.string()).max(12).describe("Non-factual copy polish and suggestions. Identify a field and actionable correction; do not invent a defect merely because stronger copy is possible."),
  scores: z.object({ specificity: z.number().int().min(1).max(5), naturalVoice: z.number().int().min(1).max(5), curiosity: z.number().int().min(1).max(5), platformFit: z.number().int().min(1).max(5) }),
});

export function inspectBrief(brief: z.infer<typeof creativeBriefSchema>, idea: string) {
  const issues: string[] = [];
  if (brief.facts.some(fact => !idea.includes(fact.sourceQuote))) issues.push("Fact anchors must quote the raw idea exactly.");
  if (!brief.angles[brief.selectedAngle]) issues.push("Selected creative angle is missing.");
  if (new Set(brief.platformDirections.map(item => item.platform)).size !== CONTENT_PLATFORMS.length) issues.push("Give each platform its own creative direction.");
  return issues;
}

export function reviewIssues(review: z.infer<typeof editorialReviewSchema>) {
  return [...review.factualErrors, ...review.languageErrors, ...review.promiseMismatches, ...review.revisions,
    ...Object.entries(review.scores).filter(([, score]) => score < 4).map(([name]) => `Rewrite ${name} to senior-editor standard; a keyword list or generic template is not acceptable.`)];
}

/** Style feedback can accompany a reviewable draft; factual contradictions cannot. */
export function editorialBlockers(review: z.infer<typeof editorialReviewSchema>) {
  return [...review.factualErrors, ...review.promiseMismatches];
}

const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function inspectAudienceCopy(plan: MasterPlan, dna: ChannelDNA) {
  const issues: string[] = [];
  const localVoice = dna.languages.some(language => /hindi|hinglish|marathi|हिंदी|मराठी/i.test(language));
  const voiceMarker = /[\u0900-\u097f]|\b(ka|ki|ke|hai|hain|hon|sare|hoga|hogi|kya|kyun|kaun|kis|kise|tum|tumhara|tera|tere|aap|apna|apne|khana|khayenge|khayega|khaya|batao|bharega|bharega|bhai|dost|aaj|ye|yeh|nahi|nahin|toh|aur|mein|mai|hum|hamara|lagega|milta|mila|nikla|paisa|paise|rang|kon|kay|aahe|tumhi|amhi|nako|konta|mhanje|khau|jo|jise|jiski|jiska|dikhaye|dikhe|banaye|banega|bhare)\b/i;
  const checkLanguage = (text: string, label: string) => {
    if (localVoice && text.trim().split(/\s+/).length >= 4 && !voiceMarker.test(text)) issues.push(`${label}: rewrite in the DNA's natural Hindi/Hinglish/Marathi voice, not English copy.`);
  };
  checkLanguage(plan.selectedTitle, "Master title");
  checkLanguage(plan.selectedHook, "Master hook");
  for (const item of plan.packages) {
    for (const field of ["title", "hook", "caption", "description", "cta"] as const) {
      if (item[field]) checkLanguage(item[field]!, `${item.platform} ${field}`);
    }
    if (item.description && normalize(item.description) === normalize(item.caption)) issues.push(`${item.platform}: description merely repeats its caption.`);
  }
  const prefixes = plan.packages.map(item => normalize(item.title).split(" ").slice(0, 4).join(" "));
  if (prefixes.some(prefix => prefixes.filter(other => other === prefix).length >= 3)) issues.push("Three platform titles share the same template opening; use distinct native angles.");
  return [...new Set(issues)];
}
