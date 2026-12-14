"use server";
import {withStructuredRepair} from "@/ai/structured-repair";
import { and,desc,eq,sql,inArray } from "drizzle-orm";
import { generateObject } from "ai";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db,databaseConfigured } from "@/db/client";
import { aiConnections,artifacts,channels,evidence as storedEvidence,performanceSnapshots,projects,publications } from "@/db/schema";
import { createUserModel } from "@/ai/model";
import { isAIProvider, type AIProviderId } from "@/ai/providers";
import type { ChannelDNA, MasterPlan } from "@/domain/contracts";
import { growthLayerDraftSchema as growthLayerSchema,engagementDraftSchema,masterPlanSchema } from "@/domain/plan-schema";
import { generatePlanDraft } from "@/ai/plan-generation";
import { inspectEpisodeReality } from "@/domain/episode-reality";
import { inspectCreativeQuality,inspectGrowthLayerQuality,inspectPackagingQuality,inspectPlanQuality } from "@/domain/plan-quality";
import { decryptSecret } from "@/lib/crypto";
import { currentUser } from "@/lib/current-user";
import { packagingEditorialRules } from "@/domain/packaging-editorial";
import { creativeBriefSchema, editorialReviewSchema, inspectAudienceCopy, inspectBrief, reviewIssues } from "@/domain/packaging-review";
import { buildCrewPlan } from "@/crew/team";
import { loadCrewMemory, memoryPrompt } from "@/crew/memory";
import { inspectCrew } from "@/domain/crew";
import {buildNativePackaging} from "@/crew/packaging";
import {savePlanRevision} from "@/data/plan-revisions";
import {planIdeaContext} from "@/domain/idea-handoff";
import {aiFailureMessage,classifyAIFailure} from "@/ai/failures";
import {editorialBlockers} from "@/domain/packaging-review";
import {audienceStrategySchema,audienceStrategyRules} from "@/domain/audience-strategy";
import {hasFreshEvidence} from "@/domain/evidence-freshness";
import {withGenerationLease} from "@/data/generation-lease";
import {analyticsPlatforms,postingTimeEvidence,channelTimezone,inspectTimingGrounding,type TimingSample} from "@/domain/channel-intelligence";
import {loadProjectTeamBrief} from "@/data/ai-workbench";


const inputSchema=z.object({projectId:z.string().uuid()});
const approvalSchema=inputSchema.extend({artifactId:z.string().uuid()});
const editSchema=z.object({
  artifactId:z.string().uuid(),
  projectId:z.string().uuid(),selectedTitle:z.string().trim().min(5).max(160),selectedHook:z.string().trim().min(5).max(500),
  script:z.array(z.object({time:z.string().trim().min(1).max(40),dialogue:z.string().trim().min(1).max(1200),visual:z.string().trim().min(1).max(1200)})).min(4).max(24),
});
const packageSetSchema=z.object({packages:masterPlanSchema.shape.packages,engagement:engagementDraftSchema,audienceStrategy:audienceStrategySchema}).describe(audienceStrategyRules);
const packagingUpgradeSchema=z.object({titleOptions:masterPlanSchema.shape.titleOptions,selectedTitle:masterPlanSchema.shape.selectedTitle,hookOptions:masterPlanSchema.shape.hookOptions,selectedHook:masterPlanSchema.shape.selectedHook,packages:masterPlanSchema.shape.packages,seo:growthLayerSchema.shape.seo});
export type PlanResult={ok:true;artifactId:string}|{ok:false;error:string};

async function savedIdeaContext(projectId:string,original:string){
  const [brief]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,projectId),eq(artifacts.kind,"idea_brief"))).orderBy(desc(artifacts.revision)).limit(1);
  const user=await currentUser();const chosen=user?await loadProjectTeamBrief(user.id,projectId):"";
  return [planIdeaContext(original,brief?.payload&&typeof brief.payload==="object"&&"candidate" in brief.payload?brief.payload.candidate:null),chosen].filter(Boolean).join("\n\n");
}

async function channelPerformanceContext(channelId:string){
  const rows=await db.select({publicationId:publications.id,externalPostId:publications.externalPostId,platform:publications.platform,publishedAt:publications.publishedAt,metrics:performanceSnapshots.metrics,capturedAt:performanceSnapshots.capturedAt,sourceStatus:performanceSnapshots.sourceStatus,dna:channels.dna}).from(publications).innerJoin(projects,eq(publications.projectId,projects.id)).innerJoin(channels,eq(projects.channelId,channels.id)).leftJoin(performanceSnapshots,eq(performanceSnapshots.publicationId,publications.id)).where(eq(projects.channelId,channelId)).orderBy(desc(performanceSnapshots.capturedAt)).limit(160);
  return rows.flatMap(row=>row.capturedAt?[{publicationId:row.publicationId,externalPostId:row.externalPostId,platform:row.platform,publishedAt:row.publishedAt?.toISOString()??null,capturedAt:row.capturedAt.toISOString(),metrics:row.metrics??{},sourceStatus:row.sourceStatus??"unverified",timezone:channelTimezone(row.dna)}]:[]) satisfies TimingSample[];
}

function growthRules({deadline,evidence,history,timezone=history[0]?.timezone??"UTC"}:{deadline:Date|null;evidence:unknown[];history:Array<TimingSample&{timezone:string}>;timezone?:string}){
  return `GROWTH LAYER — REQUIRED:
- Return timing, seo and engagement objects. Current time is ${new Date().toISOString()}; project deadline is ${deadline?.toISOString()??"not set"}.
- Trend status and expiry must use only verified evidence recency. If evidence cannot prove a trend, use unknown or evergreen and LOW confidence—never invent momentum.
- No audience-online heatmap is supplied. Historical rows can include repeated snapshots of one video: they are not independent evidence of peak hours. Unless there are at least 12 distinct same-platform videos of comparable duration/orientation measured at the same elapsed age, use source_evidence or audience_estimate and label timing an experiment, not a proven best time. Missing data is not zero.
- recommendedPublishAt, shootBy and publishBy must be future ISO timestamps. publishBy must not exceed the project deadline when one exists.
- Give a distinct local day/time and short reason for all six platforms. Timezone must match the creator's region.
- SEO must separate discovery terms from channel/series identity. Use the channel name naturally, not as forced hashtag stuffing. Create one memorable repeatable series identity only when it fits.
- Platform titles, descriptions, keywords and hashtags remain in packages; the SEO object explains the shared search intent, ranked keyword roles and long-term brand-memory rule.
- engagement.scriptLine must be copied exactly from a spoken script beat. Invite one low-friction relevant audience choice or question at an appropriate point, without interrupting the payoff; matchSignals describe likely genuine answers, not a forced comment keyword.
- Return engagement.writing version=1: explain hookPromise, truthful payoff and commentReason. Optional pinnedCommentDraft adds a distinct useful detail or follow-up; it is not posted or automatically pinned.
- No per-video requested-link or DM-delivery capability has been confirmed at this planning stage. Do not promise comment LOC/LINK fulfilment or automatic messages. Engagement remains draft_only; saved comments may inform private reply suggestions, not automatic public sends.
- Any viewer participation/reward challenge is only an optional writing.challengeProposal requiring explicit creator approval of rules, follow-through and boundaries. Do not add an invented prize, rupee amount, comment target, menu item, consent or future commitment to the spoken script or platform copy.
VERIFIED EVIDENCE RECENCY:${JSON.stringify(evidence)}
CHANNEL PERFORMANCE HISTORY:${JSON.stringify(history)}
CALCULATED POSTING-TIME EVIDENCE:${JSON.stringify(analyticsPlatforms.map(platform=>({platform,timing:postingTimeEvidence(history,platform,timezone)})))}
Use channel_history only for a supplied status=experiment window. Name its platform in basisLabel and use a clock time within that window. Other platforms remain estimates. Never call a history comparison a proven best time.`;
}

export async function generatePlanAction(input:unknown):Promise<PlanResult>{
  const signal=AbortSignal.timeout(270_000);
  if(!databaseConfigured)return{ok:false,error:"Database is unavailable."};const user=await currentUser();if(!user)return{ok:false,error:"Sign in with Google first."};const parsed=inputSchema.safeParse(input);if(!parsed.success)return{ok:false,error:"Choose a valid project."};
  const rows=await db.select({project:projects,dna:channels.dna}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);const row=rows[0];if(!row)return{ok:false,error:"Project was not found in this workspace."};
  const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect and verify an AI Brain first."};
  const[ideaArtifact]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,row.project.id),eq(artifacts.kind,"idea_brief"))).orderBy(desc(artifacts.revision)).limit(1);
  const brief=ideaArtifact?.payload&&typeof ideaArtifact.payload==="object"?ideaArtifact.payload:{};
  const origin=brief&&"origin" in brief&&["radar","idea_lab"].includes(String(brief.origin))?String(brief.origin):"personal";
  const evidenceList=brief&&"evidence" in brief&&Array.isArray(brief.evidence)?brief.evidence:[];
  const submittedEvidence=evidenceList.flatMap(item=>{
    if(!item||typeof item!=="object"||!("id" in item)||typeof item.id!=="string")return[];
    const record=item as Record<string,unknown>;
    return[{id:item.id,platform:record.platform,title:record.title,url:record.url,excerpt:record.excerpt,capturedAt:record.capturedAt}];
  });
  const candidate=brief&&"candidate" in brief&&brief.candidate&&typeof brief.candidate==="object"?brief.candidate:null;
  const evidenceRows=submittedEvidence.length?await db.select({id:storedEvidence.id,payload:storedEvidence.payload,expiresAt:storedEvidence.expiresAt}).from(storedEvidence).where(and(eq(storedEvidence.channelId,row.project.channelId),inArray(storedEvidence.id,submittedEvidence.map(item=>item.id)))):[];
  if(origin==="radar"&&candidate&&"origin" in candidate&&candidate.origin==="trend_backed"&&(!submittedEvidence.length||!hasFreshEvidence(submittedEvidence.map(item=>item.id),evidenceRows,Date.now())))return {ok:false,error:"This idea's source evidence needs refreshing before it can support a current trend plan. Update Radar and select a fresh direction."};
  const verifiedEvidence=evidenceRows.filter(item=>hasFreshEvidence([item.id],evidenceRows,Date.now())).map(item=>({...item.payload,id:item.id}));
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<PlanResult>({userId:user.id,scope:`project:${row.project.id}`,task:"plan",projectId:row.project.id,expectedRevision:row.project.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  const idea=await savedIdeaContext(row.project.id,row.project.originalIdea);
  const performanceHistory=await channelPerformanceContext(row.project.channelId);
  const timingEvidence=analyticsPlatforms.map(platform=>({platform,timing:postingTimeEvidence(performanceHistory,platform,channelTimezone(row.dna))}));
  const memory=await loadCrewMemory(user.id,row.project.channelId);
  const artifactId=randomUUID();
  const key=decryptSecret(brain.encryptedKey);
  const model=createUserModel(brain.provider,key,brain.model);
  const basePrompt=`You are one coordinated senior social-media team: strategist, researcher, hook writer, script writer, director, editor, SEO lead and six platform leads. Produce one specific shoot-ready plan; every line must serve the same creative promise.\nCHANNEL DNA:\n${JSON.stringify(row.dna)}\nCREATOR'S RAW IDEA:\n${idea}\nIDEA ORIGIN: ${origin}\nRADAR CANDIDATE:\n${JSON.stringify(candidate)}\nVERIFIED SOURCE EVIDENCE:\n${JSON.stringify(verifiedEvidence)}\nRULES:\n- Preserve actual people, price, place, food, challenge mechanics and result. Never change facts or amounts.\n- Use the creator's preferred DNA language and natural code-switching.\n- Avoid generic filler and fake clickbait. Create a truthful curiosity gap with immediate stakes and one relevant emoji in the recommended master title.\n- Anchor each title to the concrete subject and viewer question of THIS format; food, prices, places and competition belong only when this episode actually includes them. selectedTitle and selectedHook must come from their option arrays.\n- Title, hook, story, payoff, SEO and CTA must express the same promise. Give viewers one relevant low-friction choice or question at a moment that fits this episode, without interrupting its earned payoff or stacking engagement requests.\n- Give precise beginner-executable phone camera, audio, light, music, safety and edit direction.\n- Return exactly one package for youtube, instagram, facebook, threads, pinterest and snapchat; never TikTok. Adapt titles, hooks, captions, descriptions, keywords, hashtags and CTAs instead of copying.\n- YouTube: searchable high-CTR title (max 100 characters) and useful description. Instagram: concise curiosity caption, natural emoji and a specific invitation when appropriate. Facebook: context-rich shareable copy. Threads: conversational question. Pinterest: discovery-led keyword title and description. Snapchat: punchy headline under 70 characters.\n- Use only verified evidence IDs: ${verifiedEvidence.map(item=>item.id).join(", ")||"none"}. Use an empty array when no verified evidence is supplied. Never invent trends, performance or sources.\n- Set sourceArtifactId to exactly "${artifactId}" in every package.\n${growthRules({deadline:row.project.deadline,evidence:verifiedEvidence,history:performanceHistory})}`;
  let generated:z.infer<typeof masterPlanSchema>|null=null,lastIssues:string[]=[];
  try{
    for(let attempt=0;attempt<2;attempt+=1){
      const result=await generatePlanDraft({signal,provider:brain.provider,system:packagingEditorialRules,model,prompt:`${basePrompt}\n${memoryPrompt(memory)}\nDo not return crew yet: specialists will add it after packaging. Budget and game examples in DNA are examples, not compulsory rules. Preserve the selected challenge. Planned unscripted outcomes must use conditional branches; never invent a winner. ${lastIssues.length?`\nThe previous draft was rejected. Correct every issue: ${lastIssues.join(" ")}`:""}`});
      const candidatePlan={...result.object,evidenceIds:verifiedEvidence.length?result.object.evidenceIds:[],packages:result.object.packages.map(item=>({...item,sourceArtifactId:artifactId}))};
      lastIssues=[...inspectCreativeQuality(candidatePlan),...inspectEpisodeReality(candidatePlan,idea,row.dna),...inspectGrowthLayerQuality(candidatePlan,row.project.deadline)];
      lastIssues.push(...inspectTimingGrounding(candidatePlan.timing,timingEvidence));
      const needsEvidence=candidate&&"origin" in candidate&&candidate.origin==="trend_backed";
      const citationsValid=(!needsEvidence||candidatePlan.evidenceIds.length>0)&&candidatePlan.evidenceIds.every(id=>verifiedEvidence.some(item=>item.id===id));
      if(!citationsValid)lastIssues.push("Radar plan did not preserve valid source citations.");
      if(!lastIssues.length){generated=candidatePlan;break}
    }
  }catch(error){console.error("Plan story/growth generation failed",{name:error instanceof Error?error.name:"unknown",kind:classifyAIFailure(error),cause:error instanceof Error&&error.cause instanceof Error?error.cause.name:undefined});return{ok:false,error:aiFailureMessage(error)}}
  if(!generated){console.error("Plan core quality exhausted",lastIssues);return{ok:false,error:"Your team couldn't finish this plan right now. Your project is safe—retry."}}
  const polished=await buildNativePackaging({signal,provider:brain.provider,key,modelName:brain.model,dna:row.dna,idea,current:generated,nextId:artifactId,deadline:row.project.deadline,allowStoryRepair:true});
  if(!polished)return{ok:false,error:"Your team couldn't finish this plan right now. Your project is safe—retry."};generated=polished;
  if(inspectTimingGrounding(generated.timing,timingEvidence).length)return {ok:false,error:"Timing claims need a grounded comparison or a clearly labelled estimate. Your saved project is unchanged."};
  // Persist the completed story before the next provider phase. The browser
  // starts a separate team request so a slow specialist cannot discard it.
  generated.teamPending=true;
  const saved=await savePlanRevision({projectId:row.project.id,expectedRevision:row.project.revision,artifactId,plan:generated,nextAction:"Complete the specialist team brief, then review the plan"});revalidatePath("/","layout");return saved;
  });
}

export async function updatePlanAction(input:unknown):Promise<PlanResult>{
  const signal=AbortSignal.timeout(270_000);
  if(!databaseConfigured)return{ok:false,error:"Database is unavailable."};const user=await currentUser();if(!user)return{ok:false,error:"Sign in with Google first."};const parsed=editSchema.safeParse(input);if(!parsed.success)return{ok:false,error:parsed.error.issues[0]?.message??"Check the plan edits."};
  const[owned]=await db.select({revision:projects.revision,channelId:channels.id,dna:channels.dna,idea:projects.originalIdea}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);if(!owned)return{ok:false,error:"Project was not found."};
  const[latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,parsed.data.projectId),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);if(!latest)return{ok:false,error:"Build a plan before editing it."};if(latest.id!==parsed.data.artifactId)return{ok:false,error:"This plan changed in another tab. Refresh before editing or rebuilding it."};const current=masterPlanSchema.safeParse(latest.payload);if(!current.success)return{ok:false,error:"The saved plan needs to be regenerated."};
  const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Reconnect your AI Brain so the whole team can re-align these edits."};
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<PlanResult>({userId:user.id,scope:`project:${parsed.data.projectId}`,task:"edit_plan",projectId:parsed.data.projectId,expectedRevision:owned.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  const model=createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model);
  const nextId=randomUUID(),titleOptions=[parsed.data.selectedTitle,...current.data.titleOptions.filter(item=>item!==parsed.data.selectedTitle)].slice(0,5),hookOptions=[parsed.data.selectedHook,...current.data.hookOptions.filter(item=>item!==parsed.data.selectedHook)].slice(0,5);
  owned.idea=await savedIdeaContext(parsed.data.projectId,owned.idea);
  let next:MasterPlan|null=null,qualityIssues:string[]=[],editorialNotes:string[]=[];
  let previousPackages:unknown=null;
  // Repair model-generated package defects without asking the creator to submit
  // the same edits repeatedly. The creator's title, hook and script stay exact.
  for(let attempt=0;attempt<2;attempt+=1){
    try{
      const result=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:AbortSignal.any([signal,AbortSignal.timeout(40_000)]),system:packagingEditorialRules,model,schema:packageSetSchema,prompt:repair+`\nAct as CreatorCrew's six coordinated platform leads. Return engagement with scriptLine copied EXACTLY from the new script; rebuild its reply guidance. The creator edited the master title, opening hook and spoken script. Rebuild all six native publishing packages so none stays stale. Preserve facts and use Channel DNA language in every title, hook, caption, description and CTA, including Pinterest; Hinglish uses natural Roman Hindi with normal English technical terms. Never reveal an unfilmed winner or claim a trend without evidence. All six titles must be distinct even after punctuation and emoji are removed; adapt the angle to each platform, not just its emoji. At least five captions must be distinct. YouTube title must be at most 100 characters. Return exactly youtube, instagram, facebook, threads, pinterest and snapchat, never TikTok. Set sourceArtifactId to "${nextId}".\nCHANNEL DNA:${JSON.stringify(owned.dna)}\nRAW IDEA:${owned.idea}\nMASTER TITLE:${parsed.data.selectedTitle}\nMASTER HOOK:${parsed.data.selectedHook}\nSCRIPT:${JSON.stringify(parsed.data.script)}\nCURRENT PLAN CONTEXT:${JSON.stringify({promise:current.data.promise,evidenceIds:current.data.evidenceIds})}\n${qualityIssues.length?`REPAIR THESE EXACT PREVIOUS PACKAGES: ${JSON.stringify(previousPackages)}\nREVIEW FINDINGS: ${qualityIssues.join(" ")}`:""}`}));
      const candidate:MasterPlan={...current.data,crew:undefined,audienceStrategy:result.object.audienceStrategy,engagement:result.object.engagement,selectedTitle:parsed.data.selectedTitle,selectedHook:parsed.data.selectedHook,script:parsed.data.script,titleOptions,hookOptions,packages:result.object.packages.map(item=>({...item,sourceArtifactId:nextId}))};
      previousPackages=result.object;
      qualityIssues=[...inspectPlanQuality(candidate),...inspectEpisodeReality(candidate,owned.idea,owned.dna),...(candidate.timing?inspectGrowthLayerQuality(candidate):[])];
      if(!qualityIssues.length){
        const reviewed=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:AbortSignal.any([signal,AbortSignal.timeout(30_000)]),system:packagingEditorialRules,model,schema:editorialReviewSchema,prompt:repair+`\nIndependently check the regenerated publishing packages after the creator edited their story. CREATOR EDITS are authoritative and must stay exact; the old AI draft is not factual evidence. Use original idea and explicit creator edits together; planned conditional results are not confirmed winners or reactions. Flag unsupported amounts, people, locations, winners, payments and promises. Mark factualErrors and promiseMismatches as blocking; give copy-polish issues as revisions/languageErrors. Blocking findings must quote an actual offending draft field and its conflicting source/rule. Do not return generic instructions, speculative risks, or language feedback as blocking findings. Hinglish allows normal English technical terms; wording need not copy the master hook verbatim. Put language defects in languageErrors only. Check distinct platform hooks, natural DNA language and factual title/hook/payoff alignment.\nDNA:${JSON.stringify(owned.dna)}\nORIGINAL IDEA:${owned.idea}\nCREATOR EDITS:${JSON.stringify(parsed.data)}\nDRAFT:${JSON.stringify(candidate)}`}));
        qualityIssues=editorialBlockers(reviewed.object);
        editorialNotes=[...inspectPackagingQuality(candidate),...inspectAudienceCopy(candidate,owned.dna),...reviewIssues(reviewed.object)];
        if(!qualityIssues.length){next=candidate;break;}
      }
    }catch(error){console.error("Edited plan package request failed",{name:error instanceof Error?error.name:"unknown",kind:classifyAIFailure(error),status:typeof error==="object"&&error!==null&&"statusCode" in error?Number(error.statusCode):undefined,cause:error instanceof Error&&error.cause instanceof Error?error.cause.name:undefined});return{ok:false,error:`${aiFailureMessage(error)} Your edits remain on screen; retry.`}}
  }
  if(!next){console.error("Edited plan quality exhausted",qualityIssues);return{ok:false,error:`Your edits remain on screen. Package checks need attention: ${qualityIssues.join(" ")}`};}
  next.teamPending=true;
  next.reviewWarnings=[...new Set(editorialNotes)].slice(0,60);
  const saved=await savePlanRevision({projectId:parsed.data.projectId,expectedRevision:owned.revision,artifactId:nextId,plan:next,nextAction:"Edited story saved; finish the specialist team brief"});revalidatePath("/","layout");return saved;
  });
}

export async function upgradePackagingAction(input:unknown):Promise<PlanResult>{
  const signal=AbortSignal.timeout(270_000);
  if(!databaseConfigured)return{ok:false,error:"Database is unavailable."};const user=await currentUser();if(!user)return{ok:false,error:"Sign in with Google first."};const parsed=approvalSchema.safeParse(input);if(!parsed.success)return{ok:false,error:"Choose a valid project."};
  const[owned]=await db.select({project:projects,dna:channels.dna}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);if(!owned)return{ok:false,error:"Project was not found."};
  const[latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);if(!latest)return{ok:false,error:"Build the plan first."};if(latest.id!==parsed.data.artifactId)return{ok:false,error:"This plan changed in another tab. Refresh before editing or rebuilding it."};const current=masterPlanSchema.safeParse(latest.payload);if(!current.success)return{ok:false,error:"The saved plan needs to be regenerated."};
  const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect and verify an AI Brain first."};const nextId=randomUUID();
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<PlanResult>({userId:user.id,scope:`project:${owned.project.id}`,task:"packaging",projectId:owned.project.id,expectedRevision:owned.project.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  owned.project.originalIdea=await savedIdeaContext(owned.project.id,owned.project.originalIdea);
  const next=await buildNativePackaging({signal,provider:brain.provider,key:decryptSecret(brain.encryptedKey),modelName:brain.model,dna:owned.dna,idea:owned.project.originalIdea,current:current.data,nextId,deadline:owned.project.deadline});
  if(!next)return{ok:false,error:"Your team couldn't finish this package right now. Your current plan is safe—retry."};
  next.crew=undefined;next.teamPending=true;
  const saved=await savePlanRevision({projectId:owned.project.id,expectedRevision:owned.project.revision,artifactId:nextId,plan:next,nextAction:"Updated packaging saved; finish the specialist team brief"});revalidatePath("/","layout");return saved;
  });
}

export async function enhancePlanAction(input:unknown):Promise<PlanResult>{
  const signal=AbortSignal.timeout(270_000);
  if(!databaseConfigured)return{ok:false,error:"Database is unavailable."};const user=await currentUser();if(!user)return{ok:false,error:"Sign in with Google first."};const parsed=approvalSchema.safeParse(input);if(!parsed.success)return{ok:false,error:"Choose a valid project."};
  const[owned]=await db.select({project:projects,dna:channels.dna}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);if(!owned)return{ok:false,error:"Project was not found."};
  const[latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);if(!latest)return{ok:false,error:"Build the creative plan first."};if(latest.id!==parsed.data.artifactId)return{ok:false,error:"This plan changed in another tab. Refresh before editing or rebuilding it."};const current=masterPlanSchema.safeParse(latest.payload);if(!current.success)return{ok:false,error:"The saved plan needs to be regenerated."};
  if(current.data.timing&&current.data.seo&&current.data.engagement)return{ok:true,artifactId:latest.id};
  const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect and verify an AI Brain first."};
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<PlanResult>({userId:user.id,scope:`project:${owned.project.id}`,task:"growth",projectId:owned.project.id,expectedRevision:owned.project.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  const[ideaArtifact]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"idea_brief"))).orderBy(desc(artifacts.revision)).limit(1);
  const brief=ideaArtifact?.payload&&typeof ideaArtifact.payload==="object"?ideaArtifact.payload:{};const evidenceList=brief&&"evidence" in brief&&Array.isArray(brief.evidence)?brief.evidence:[];
  const history=await channelPerformanceContext(owned.project.channelId);const nextId=randomUUID();
  const model=createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model);
  try{
    const result=await withStructuredRepair(repair=>generateObject({maxRetries:0,abortSignal:AbortSignal.timeout(25_000),system:packagingEditorialRules,model,schema:growthLayerSchema,prompt:repair+`\nAct as CreatorCrew's coordinated timing strategist, SEO/brand lead and engagement lead. Add only the missing growth layer to this approved creative plan. Do not rewrite the title, hook, script, shoot plan, edit direction or platform packages.\nCHANNEL DNA:${JSON.stringify(owned.dna)}\nRAW IDEA:${owned.project.originalIdea}\nCURRENT PLAN:${JSON.stringify(current.data)}\n${growthRules({deadline:owned.project.deadline,evidence:evidenceList,history})}`}));
    const next={...current.data,...result.object,packages:current.data.packages.map(item=>({...item,sourceArtifactId:nextId}))};const issues=[...inspectGrowthLayerQuality(next,owned.project.deadline),...inspectTimingGrounding(next.timing,analyticsPlatforms.map(platform=>({platform,timing:postingTimeEvidence(history,platform,channelTimezone(owned.dna))})))];if(issues.length){console.error("Growth layer quality exhausted",issues);return{ok:false,error:"Your team couldn't finish the growth layer right now. The original plan is safe—retry."}};
    const saved=await savePlanRevision({projectId:owned.project.id,expectedRevision:owned.project.revision,artifactId:nextId,plan:next,nextAction:"Review and approve the growth plan"});revalidatePath("/","layout");return saved;
  }catch{return{ok:false,error:"Your AI Brain could not add the growth layer. The original plan is safe—retry in a moment."}}
  });
}

export async function approvePlanAction(input:unknown):Promise<PlanResult>{
  if(!databaseConfigured)return{ok:false,error:"Database is unavailable."};const user=await currentUser();if(!user)return{ok:false,error:"Sign in with Google first."};const parsed=approvalSchema.safeParse(input);if(!parsed.success)return{ok:false,error:"Choose a valid project."};
  const[owned]=await db.select({revision:projects.revision}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);if(!owned)return{ok:false,error:"Project was not found."};
  const[latest]=await db.select({id:artifacts.id,payload:artifacts.payload,approved:artifacts.approved}).from(artifacts).where(and(eq(artifacts.projectId,parsed.data.projectId),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);if(!latest)return{ok:false,error:"Build a plan before approving it."};if(latest.id!==parsed.data.artifactId)return{ok:false,error:"A newer plan exists. Refresh and review it before approval."};const approvedPlan=masterPlanSchema.safeParse(latest.payload);if(!approvedPlan.success)return{ok:false,error:"This plan is incomplete. Regenerate it before approval."};
  if(approvedPlan.data.teamPending)return{ok:false,error:"Complete the specialist team brief before approving this plan."};
  if(approvedPlan.data.crew&&inspectCrew(approvedPlan.data.crew,approvedPlan.data).length)return{ok:false,error:"Your team brief needs realignment before approval."};
  const result=await db.transaction(async tx=>{
    const [locked]=await tx.select({revision:projects.revision}).from(projects).where(eq(projects.id,parsed.data.projectId)).for("update");
    if(!locked||locked.revision!==owned.revision)return{ok:false as const,error:"The project changed. Refresh and review before approval."};
    const [current]=await tx.select({id:artifacts.id}).from(artifacts).where(and(eq(artifacts.projectId,parsed.data.projectId),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);
    if(current?.id!==parsed.data.artifactId)return{ok:false as const,error:"A newer plan exists. Refresh and review before approval."};
    const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,parsed.data.projectId));
    if(posts.some(post=>!["draft","failed"].includes(post.status)))return latest.approved?{ok:true as const,artifactId:current.id}:{ok:false as const,error:"Delivery has started. Keep the approved release unchanged and create a new project for the next episode."};
    await tx.update(artifacts).set({approved:false}).where(and(eq(artifacts.projectId,parsed.data.projectId),eq(artifacts.kind,"master_plan")));
    await tx.update(artifacts).set({approved:true}).where(eq(artifacts.id,current.id));
    await tx.update(projects).set({title:approvedPlan.data.selectedTitle,stage:"edit",nextAction:"Upload the final edited video",revision:sql`${projects.revision}+1`,updatedAt:new Date()}).where(eq(projects.id,parsed.data.projectId));
    return{ok:true as const,artifactId:current.id};
  });revalidatePath("/","layout");return result;
}
