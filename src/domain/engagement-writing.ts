import {z} from "zod";
import type {EngagementLoop,MasterPlan} from "./contracts";

/** Optional on stored plans; required by fresh growth-generation contracts. */
export const engagementWritingSchema=z.object({
  version:z.literal(1),
  hookPromise:z.string().trim().min(10).max(600).describe("The specific truthful question or benefit the opening promises, never a claim of reach."),
  payoff:z.string().trim().min(10).max(600).describe("The filmed answer, useful takeaway or conditional unscripted reveal that pays off that promise."),
  commentReason:z.string().trim().min(10).max(600).describe("Why this audience can easily answer the one scriptLine question or choice; not a second CTA."),
  pinnedCommentDraft:z.string().trim().min(5).max(1000).optional().describe("Optional private pinned-comment suggestion adding a useful detail or follow-up, not repeating scriptLine/caption and not automatically pinned."),
  challengeProposal:z.object({
    status:z.literal("requires_creator_approval"),
    invitation:z.string().trim().min(10).max(500),
    rules:z.string().trim().min(20).max(1000),
    followThrough:z.string().trim().min(20).max(1000),
    boundaries:z.string().trim().min(15).max(600),
  }).optional().describe("Only an optional viewer-participation challenge proposal; never invent creator approval, a prize, money, a threshold or a future commitment in public copy."),
});
export type EngagementWriting=z.infer<typeof engagementWritingSchema>;

export const engagementFirstRules=`ENGAGEMENT-FIRST SCRIPTING STANDARD
Earn attention with a truthful opening promise and deliver its payoff: action, answer, demonstration, emotion or a clearly conditional real outcome. Do not add a fake winner, price, reaction, menu fact, challenge or future commitment to make a script more clickable. No fixed algorithm weights or guaranteed reach, views, push or virality.
Invite one relevant, low-friction audience response when it fits this episode: a concrete choice, prediction, lived experience or useful question that can be answered without research. Write it in the creator's natural voice, with a placement that does not interrupt the earned payoff. A question in the opening hook alone is not an audience invitation. Do not stack like/comment/save/share/follow requests or force engagement bait into a quiet or unsuitable format.
Save value must be a genuine reusable detail; share value must name a real audience relationship/reason. It is valid for entertainment not to be save-first. These are creative priorities, not compulsory save/share CTAs.
When returning an engagement object, populate writing version=1: hookPromise, payoff and commentReason. Its existing scriptLine is the single spoken audience invitation and must occur exactly in dialogue. An optional pinnedCommentDraft is a private suggestion adding one useful detail or follow-up, distinct from the script line and posted caption; do not present it as already posted or automatically pinned.
Never offer 'comment LOC/LINK and receive a DM/link', automatic DMs, requested-link replies or similar fulfilment unless trusted application context confirms that exact video's delivery capability and approved flow. An account Connected badge or a creator's wish is not confirmation. At the script/idea stage with no confirmed video capability, use a simple relevant question instead; no keyword-to-DM promise.
Viewer challenges are optional, never a generic 100-likes/prize trick. Only propose one when genuinely appropriate and feasible. Put the full invitation, explicit rules, real follow-through and consent/budget/privacy boundaries in writing.challengeProposal with status=requires_creator_approval. Do not turn a proposal into a spoken/public prize, payment, target or future-video promise. The creator must explicitly approve the genuine rules and follow-through before using it; never infer approval or invent a price, prize, target or participation consent. Preserve any real on-camera game's already confirmed mechanics; do not impose a challenge on a non-challenge episode.`;

const normalize=(value:string)=>value.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const audienceInvite=/(?:\b(?:you|your|would you|which|choose|pick|tell|comment|batao|tum|aap|tumhara|aapka|kaunsa|konsa|kis|kiske)\b|बताओ|आप|तुम|कौन)/iu;
const questionOrChoice=/(?:[?？]|\bor\b|\bya\b|\bbatao\b|\bchoose\b|\bpick\b|बताओ|या)/iu;
const guarantee=/(?:(?:guaranteed?|100\s*%|pakka|पक्का|गारंटी).{0,35}(?:viral|reach|views|boost|push|वायरल)|(?:viral|reach|views|boost|push|वायरल).{0,25}(?:guaranteed?|pakka|गारंटी))/iu;
const keywordRequest=/(?:\b(?:comment|type|reply|likho|bolo)\b(?:\s+(?:with|the|word|keyword|mein|me))?\s*["'“”‘’]?(?:loc|link)["'“”‘’]?(?=\s|[!,.?]|$)|\bloc\b\s+(?:comment|likho|bolo)\b|(?:कमेंट|लिखो)\s*["'“”‘’]?(?:loc|link))/iu;
const deliveryPromise=/(?:(?:\b(?:send|bhej\w*|mil\s+jayega|automatic\w*|instantly)\b).{0,45}\b(?:dm|inbox)\b|\b(?:dm|inbox)\b.{0,45}\b(?:send|bhej\w*|mil\s+jayega|automatic\w*|instantly)\b)/giu;
const directDmPromise=/\b(?:i|we)(?:['’]ll|\s+will|\s+can)?\s+(?:dm|message)\s+you\b/giu;
const promisedLinkReply=/\b(?:comment|type|reply)\b.{0,55}\b(?:send|reply|bhej\w*|milega)\b.{0,45}\b(?:link|location|address)\b/iu;
const requestedDmFulfilment=/\bdm\s+(?:me|us)\s+(?:for|to\s+(?:get|receive))\s+(?:the\s+)?(?:link|location|address)\b/iu;
const negatedPromise=/\b(?:no|not|never|don't|won't|cannot|can't|nahi|nahin)\b|नहीं/iu;

/** Application-owned capability only; do not set it from generated text or a badge. */
export function inspectEngagementCopy(text:string,{requestedLinkReplyConfirmed=false}:{requestedLinkReplyConfirmed?:boolean}={}){
  const issues:string[]=[];
  if(guarantee.test(text))issues.push("Remove unsupported reach, views or virality guarantees.");
  const promisedDm=[...text.matchAll(deliveryPromise),...text.matchAll(directDmPromise)].some(match=>!negatedPromise.test(text.slice(Math.max(0,match.index-20),match.index+match[0].length)));
  if(!requestedLinkReplyConfirmed&&(keywordRequest.test(text)||promisedLinkReply.test(text)||requestedDmFulfilment.test(text)||promisedDm))issues.push("Do not promise LOC/link-request or DM delivery without a confirmed capability for this exact video.");
  if(/\btag\s+(?:3|three|5|five|10|ten)\s+(?:friends?|people)\b/iu.test(text)||/\blike\b.{0,20}\bshare\b.{0,20}\b(?:subscribe|follow)\b/iu.test(text))issues.push("Replace stacked or quota-based engagement bait with one relevant audience response.");
  if(/(?:\b\d+\s*(?:likes?|comments?|shares?)\b|\b(?:likes?|comments?|shares?)\s*(?:hit|reach|cross|pahunch|ho\s*gaye).{0,12}\d+).{0,100}(?:₹|\brs\.?\b|prize|giveaway|reward|pay|next\s+(?:video|episode)|challenge|karenge|karunga|dunga|दूंगा)/iu.test(text))issues.push("A viewer-threshold challenge or reward needs explicit creator-approved rules and follow-through; keep an unapproved proposal out of public script/copy.");
  return [...new Set(issues)];
}

export function inspectEngagementWriting(plan:MasterPlan){
  const issues:string[]=[];
  const publicFields=[...plan.script.map(beat=>beat.dialogue),...plan.packages.flatMap(item=>[item.title,item.hook,item.caption,item.description??"",item.cta])];
  for(const text of publicFields)issues.push(...inspectEngagementCopy(text));
  const writing=plan.engagement?.writing;
  if(!writing)return [...new Set(issues)];
  const invitation=plan.engagement!.scriptLine;
  if(!audienceInvite.test(invitation)||!questionOrChoice.test(invitation))issues.push("The engagement line needs one easy episode-specific audience question or choice, not only a statement.");
  if(normalize(invitation)===normalize(plan.selectedHook))issues.push("The opening hook alone is not an audience-response line; add one natural invitation at an appropriate moment.");
  if(!plan.script.some(beat=>beat.dialogue.includes(invitation)))issues.push("The single engagement invitation must appear exactly in the spoken script.");
  if(writing.pinnedCommentDraft){
    const pinned=normalize(writing.pinnedCommentDraft);
    if([invitation,...plan.packages.flatMap(item=>[item.caption,item.cta])].some(value=>pinned===normalize(value)))issues.push("The pinned comment draft must add something useful, not repeat the spoken invitation or posted caption.");
    issues.push(...inspectEngagementCopy(writing.pinnedCommentDraft));
  }
  return [...new Set(issues)];
}

/** Human-readable editor handoff; copying these private notes grants no send. */
export function engagementBriefLines(engagement?:EngagementLoop){
  if(!engagement)return [];
  const writing=engagement.writing;
  return [
    "## Engagement — spoken line, not an extra stacked CTA",
    `- **Audience invitation:** ${engagement.scriptLine}`,
    `- **Placement:** ${engagement.scriptPlacement}`,
    `- **Intent:** ${engagement.intent}`,
    ...(writing?[
      `- **Truthful opening promise:** ${writing.hookPromise}`,
      `- **Earned payoff:** ${writing.payoff}`,
      `- **Why someone can answer:** ${writing.commentReason}`,
      ...(writing.pinnedCommentDraft?[`### Optional pinned comment — PRIVATE DRAFT, not spoken or automatically posted\n${writing.pinnedCommentDraft}`]:[]),
      ...(writing.challengeProposal?[
        "### Optional audience challenge — PROPOSAL ONLY; explicit creator approval required before public use",
        `Invitation: ${writing.challengeProposal.invitation}`,
        `Rules: ${writing.challengeProposal.rules}`,
        `Follow-through: ${writing.challengeProposal.followThrough}`,
        `Limits and consent: ${writing.challengeProposal.boundaries}`,
      ]:[]),
    ]:[]),
    "No public reply, DM, pinned comment or audience challenge is approved or delivered by copying this brief.",
    "",
  ];
}
