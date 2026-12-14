import type { MasterPlan } from "./contracts";
import { CONTENT_PLATFORMS } from "./platforms";
import {inspectEngagementWriting} from "./engagement-writing";

const genericCopy = /\b(the .{0,30} trick that changed|changed how i (?:do|think)|here is the one result|you won'?t believe)\b/i;
const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const hasEmoji = (value: string) => /\p{Extended_Pictographic}/u.test(value);

export function inspectCreativeQuality(plan: MasterPlan) {
  const issues: string[] = [...inspectEngagementWriting(plan)];
  if (!plan.titleOptions.includes(plan.selectedTitle)) issues.push("Selected title is not one of the approved title options.");
  if (!plan.hookOptions.includes(plan.selectedHook)) issues.push("Selected hook is not one of the approved hook options.");
  if (genericCopy.test(plan.selectedTitle) || genericCopy.test(plan.selectedHook)) issues.push("Master title or hook uses generic filler copy.");
  if (!plan.script.some(beat => /\?|comment|batao|kaun|kya lagta|choose|tell me/i.test(beat.dialogue))) issues.push("Script has no natural audience-engagement line.");

  return [...new Set(issues)];
}

export function inspectPlanQuality(plan: MasterPlan) {
  const issues: string[] = [...inspectCreativeQuality(plan)];

  const platforms = new Set(plan.packages.map(item => item.platform));
  if (platforms.size !== CONTENT_PLATFORMS.length || CONTENT_PLATFORMS.some(platform => !platforms.has(platform))) issues.push("Platform package set is incomplete or duplicated.");
  if (new Set(plan.packages.map(item => normalize(item.title))).size !== plan.packages.length) issues.push("Platform titles were copied instead of adapted.");
  if (new Set(plan.packages.map(item => normalize(item.caption))).size < 5) issues.push("Platform captions are not sufficiently native.");
  for (const item of plan.packages) {
    if (genericCopy.test(item.title) || genericCopy.test(item.caption)) issues.push(`${item.platform} package uses generic filler copy.`);
    if (!item.title.trim() || !item.caption.trim() || !item.cta.trim() || !item.keywords.length) issues.push(`${item.platform} package is missing usable publishing copy.`);
    if (item.platform === "youtube" && item.title.length > 100) issues.push("YouTube title exceeds 100 characters.");
  }
  return [...new Set(issues)];
}

export function inspectPackagingQuality(plan: MasterPlan) {
  const issues: string[] = [];
  if (!hasEmoji(plan.selectedTitle)) issues.push("Recommended master title needs one relevant attention cue or emoji.");
  if (plan.packages.filter(item => hasEmoji(item.title)).length < 3) issues.push("Platform titles need more natural visual attention cues.");
  if (new Set(plan.packages.map(item => normalize(item.hook))).size < 5) issues.push("Platform hooks were copied instead of adapted.");
  for (const item of plan.packages) {
    if (item.keywords.length < 3) issues.push(`${item.platform} needs at least three relevant keywords.`);
    if (item.hashtags.length < 2) issues.push(`${item.platform} needs a focused hashtag set.`);
    if (["youtube","facebook","pinterest"].includes(item.platform) && (!item.description || item.description.trim().length < 40)) issues.push(`${item.platform} needs a useful platform-native description.`);
    if (item.platform === "snapchat" && item.title.length > 70) issues.push("Snapchat headline is too long.");
    if (item.platform === "threads" && !/[?？]/u.test(`${item.title} ${item.caption} ${item.cta}`)) issues.push("Threads package needs a conversational question.");
  }
  return [...new Set(issues)];
}

export function inspectGrowthLayerQuality(plan: MasterPlan, deadline?: Date | null) {
  const issues: string[] = [];
  if (!plan.timing || !plan.seo || !plan.engagement) return ["Timing, SEO/brand or engagement handoff is missing."];
  const slots = new Set(plan.timing.platformSlots.map(item => item.platform));
  if (CONTENT_PLATFORMS.some(platform => !slots.has(platform))) issues.push("Platform timing set is incomplete.");
  const recommended = Date.parse(plan.timing.recommendedPublishAt), publishBy = Date.parse(plan.timing.publishBy), shootBy = Date.parse(plan.timing.shootBy);
  if (![recommended,publishBy,shootBy].every(Number.isFinite)) issues.push("Timing dates are invalid.");
  if (recommended > publishBy || shootBy > publishBy) issues.push("Recommended timing falls outside the trend window.");
  if (deadline && publishBy > deadline.getTime()) issues.push("Trend window exceeds the creator's project deadline.");
  const scriptText = normalize(plan.script.map(beat => beat.dialogue).join(" "));
  if (!scriptText.includes(normalize(plan.engagement.scriptLine))) issues.push("Engagement line is not present in the spoken script.");
  if (plan.engagement.mode !== "draft_only") issues.push("Engagement automation must remain approval-first.");
  const brandRoles = new Set(plan.seo.keywordPlan.map(item => item.role));
  if (!brandRoles.has("brand") || !brandRoles.has("discovery")) issues.push("SEO plan must separate discovery and branded growth keywords.");
  return [...new Set(issues)];
}
