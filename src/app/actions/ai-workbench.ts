"use server";
import {randomUUID} from "node:crypto";
import {and,desc,eq,sql} from "drizzle-orm";
import {z} from "zod";
import {generateText} from "ai";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {aiConnections,artifacts,channels,comments,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {companionReplySuggestions} from "@/domain/companion-replies";
import {hookCandidates,hookChecks,selectedHookAnswer} from "@/domain/hook-showdown";
import {creatorPlanFromAnswer} from "@/domain/creator-plan";
import {subscriptionMode} from "@/assistant/state";
import {createUserModel} from "@/ai/model";
import {isAIProvider} from "@/ai/providers";
import {decryptSecret} from "@/lib/crypto";
import {withGenerationLease} from "@/data/generation-lease";
import {loadWorkbenchContext,readWorkbenchDraft,workbenchHash} from "@/data/ai-workbench";
import {compareWorkbench,workbenchNextHref,teamBriefText,workbenchInputSchema,workbenchPrompt,workbenchResultError,workbenchResultsSchema,workbenchSourceSchema,type WorkbenchDraft} from "@/domain/ai-workbench";
import {creativeDirections,repeatedDirectionTitles} from "@/domain/creative-directions";

type Failure={ok:false;error:string};type DraftResult={ok:true;draft:WorkbenchDraft}|Failure;
const prepareSchema=z.object({input:workbenchInputSchema,requestId:z.string().uuid()}).strict();
const reference=z.object({id:z.string().uuid(),version:z.number().int().positive()}).strict();
async function identity(){if(!databaseConfigured)return null;return await currentUser();}
async function ownedDraft(userId:string,id:string){const[row]=await db.select().from(jobs).where(and(eq(jobs.id,id),eq(jobs.type,"ai_workbench"),sql`${jobs.input}->>'userId'=${userId}`)).limit(1);return row&&readWorkbenchDraft(row)?row:null;}
async function fresh(userId:string,row:typeof jobs.$inferSelect){const draft=readWorkbenchDraft(row);if(!draft)return false;const current=await loadWorkbenchContext(userId,draft.input);return Boolean(current&&workbenchHash(current)===row.input.contextHash);}

export async function prepareAIWorkbenchAction(input:unknown):Promise<DraftResult>{
  const parsed=prepareSchema.safeParse(input);if(!parsed.success)return{ok:false,error:parsed.error.issues[0]?.message??"Check your brief."};
  try{const user=await identity();if(!user)return{ok:false,error:"Sign in to your own workspace first."};
    const context=await loadWorkbenchContext(user.id,parsed.data.input);if(!context)return{ok:false,error:"Choose a channel and project in your own workspace."};
    if(["engage","learn"].includes(parsed.data.input.task)&&!context.project)return{ok:false,error:"Choose the project whose saved comments or metrics you want to review."};
    const key=`ai-workbench:${user.id}:${parsed.data.requestId}`,creativeHash=workbenchHash(parsed.data.input);
    const[row]=await db.insert(jobs).values({projectId:context.project?.id,type:"ai_workbench",status:"completed",idempotencyKey:key,
      input:{userId:user.id,channelId:context.channel.id,creative:parsed.data.input,creativeHash,context,contextHash:workbenchHash(context)},output:{version:1,results:{pro:"",api:""}}}).onConflictDoNothing({target:jobs.idempotencyKey}).returning();
    const existing=row??await ownedDraft(user.id,(await db.select({id:jobs.id}).from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1))[0]?.id??"");
    if(!existing||existing.input.creativeHash!==creativeHash)return{ok:false,error:"This request already belongs to another brief. Start a new brief for changes."};
    const draft=readWorkbenchDraft(existing);if(!draft)return{ok:false,error:"This saved brief could not be opened."};revalidatePath("/settings/assistant");return{ok:true,draft};
  }catch{return{ok:false,error:"The brief save could not be confirmed. Retry the same brief before changing it."};}
}

export async function saveAIWorkbenchResultsAction(input:unknown):Promise<DraftResult>{
  const parsed=reference.extend({results:workbenchResultsSchema}).safeParse(input);if(!parsed.success)return{ok:false,error:"Paste a valid answer of at most 24,000 characters in each box."};
  try{const user=await identity();if(!user)return{ok:false,error:"Sign in first."};const owned=await ownedDraft(user.id,parsed.data.id);if(!owned)return{ok:false,error:"This brief is not in your workspace."};
    const draft=readWorkbenchDraft(owned)!;if(!await fresh(user.id,owned))return{ok:false,error:"The saved channel, project or evidence changed. Start a fresh brief; your previous answers are preserved."};
    for(const text of [parsed.data.results.pro,parsed.data.results.api]){const error=workbenchResultError(text,draft.prompt);if(error)return{ok:false,error};}
    if(!parsed.data.results.pro&&!parsed.data.results.api)return{ok:false,error:"Paste at least one generated answer."};
    if(parsed.data.results.apiGenerationId){const[generation]=await db.select().from(jobs).where(and(eq(jobs.id,parsed.data.results.apiGenerationId),eq(jobs.type,"ai_workbench_api"),eq(jobs.status,"completed"),sql`${jobs.input}->>'userId'=${user.id}`,sql`${jobs.input}->>'workbenchId'=${owned.id}`)).limit(1);
      if(!generation||generation.output?.text!==parsed.data.results.api)return{ok:false,error:"The generated API answer was edited. Clear its receipt and save it as a pasted answer."};}
    return await db.transaction(async tx=>{const[row]=await tx.select().from(jobs).where(eq(jobs.id,owned.id)).for("update");if(!row||row.input.userId!==user.id)return{ok:false as const,error:"This brief is unavailable."};
      if(row.output?.handoff)return{ok:false as const,error:"This exact brief was already handed to the team. Start a new comparison for changes."};
      if(workbenchHash(row.output?.results)===workbenchHash(parsed.data.results))return{ok:true as const,draft:readWorkbenchDraft(row)!};
      if(row.output?.version!==parsed.data.version)return{ok:false as const,error:"Another tab saved this comparison. Reopen the latest saved version before editing."};
      const[updated]=await tx.update(jobs).set({output:{...row.output,version:parsed.data.version+1,results:parsed.data.results,comparison:compareWorkbench(parsed.data.results,draft.input)},updatedAt:new Date()}).where(eq(jobs.id,row.id)).returning();
      revalidatePath("/settings/assistant");return{ok:true as const,draft:readWorkbenchDraft(updated)!};});
  }catch{return{ok:false,error:"Results could not be confirmed saved. Keep the text and retry the same save."};}
}

export async function generateAIWorkbenchAPIAction(input:unknown):Promise<{ok:true;id:string;text:string;provider:string;model:string}|Failure>{
  const parsed=reference.extend({costApproved:z.literal(true)}).safeParse(input);if(!parsed.success)return{ok:false,error:"Explicitly approve one API request first. This is separate from your Pro subscription."};
  try{const user=await identity();if(!user)return{ok:false,error:"Sign in first."};const row=await ownedDraft(user.id,parsed.data.id);if(!row)return{ok:false,error:"This brief is not in your workspace."};const draft=readWorkbenchDraft(row)!;
    if(row.output?.handoff||draft.version!==parsed.data.version||!await fresh(user.id,row))return{ok:false,error:"This brief changed or was handed off. Reopen it before starting a request."};
    if(await subscriptionMode(user.id))return{ok:false,error:"API generation is off in your current assistant mode. Paste an existing API answer, or use Pro only. No saved key was activated."};
    return await withGenerationLease({userId:user.id,scope:`channel:${draft.input.channelId}`,task:"ai_workbench",...(draft.context.project?{projectId:draft.context.project.id,expectedRevision:draft.context.project.revision}:{} )},async()=>{
      const key=`ai-workbench-api:${user.id}:${row.id}`;
      const[existing]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
      if(existing){if(existing.status==="completed"&&typeof existing.output?.text==="string")return{ok:true as const,id:existing.id,text:existing.output.text,provider:String(existing.input.provider),model:String(existing.input.model)};
        return{ok:false as const,error:"This brief already started an API attempt. Check provider usage and saved work; no automatic or uncertain retry was made. Copy a new brief only when you intend a new request."};}
      const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
      if(!brain||!isAIProvider(brain.provider))return{ok:false as const,error:"No active verified API connection. Paste an existing API answer, or use Pro only."};
      const[claim]=await db.insert(jobs).values({projectId:draft.context.project?.id,type:"ai_workbench_api",status:"processing",idempotencyKey:key,input:{userId:user.id,channelId:draft.input.channelId,workbenchId:row.id,provider:brain.provider,model:brain.model,contextHash:row.input.contextHash}}).onConflictDoNothing({target:jobs.idempotencyKey}).returning({id:jobs.id});
      if(!claim)return{ok:false as const,error:"This API attempt is already claimed. No second request was made."};
      try{const result=await generateText({model:createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model),prompt:draft.prompt,maxOutputTokens:6500,maxRetries:0,abortSignal:AbortSignal.timeout(90_000)});
        if(result.finishReason==="length"||result.text.length>24000||workbenchResultError(result.text,draft.prompt)||!result.text.trim())throw new Error("incomplete_output");
        const text=result.text.trim();await db.update(jobs).set({status:"completed",output:{text},updatedAt:new Date()}).where(eq(jobs.id,claim.id));
        return{ok:true as const,id:claim.id,text,provider:brain.provider,model:brain.model};
      }catch{await db.update(jobs).set({status:"failed",error:"API answer did not complete. No automatic retry or fallback.",updatedAt:new Date()}).where(eq(jobs.id,claim.id));return{ok:false as const,error:"API answer did not complete. Check provider quota and saved work before another attempt; no retry or fallback was made."};}
    });
  }catch{return{ok:false,error:"API confirmation was interrupted. Reopen this brief before any new attempt."};}
}

export async function handoffAIWorkbenchAction(input:unknown):Promise<DraftResult>{
  const parsed=reference.extend({source:workbenchSourceSchema,choice:z.number().int().min(0).max(11).optional(),reviewed:z.literal(true),sameBriefConfirmed:z.literal(true)}).safeParse(input);if(!parsed.success)return{ok:false,error:"Choose the exact answer and confirm your factual review before handing it to the team."};
  try{const user=await identity();if(!user)return{ok:false,error:"Sign in first."};const owned=await ownedDraft(user.id,parsed.data.id);if(!owned)return{ok:false,error:"This comparison is not in your workspace."};
    if(owned.output?.handoff){const saved=readWorkbenchDraft(owned)!;return saved.handoff?.source===parsed.data.source&&(parsed.data.choice===undefined||saved.handoff.choice===parsed.data.choice)?{ok:true,draft:saved}:{ok:false,error:"A different answer was already handed off. Start a new comparison for changes."};}
    if(!await fresh(user.id,owned))return{ok:false,error:"The project, DNA or saved evidence changed. Start a new brief so the team receives current context."};
    return await db.transaction(async tx=>{
      const[row]=await tx.select().from(jobs).where(eq(jobs.id,owned.id)).for("update");const draft=row?readWorkbenchDraft(row):null;
      if(!row||!draft||row.input.userId!==user.id)return{ok:false as const,error:"This brief is unavailable."};
      if(draft.handoff)return draft.handoff.source===parsed.data.source&&(parsed.data.choice===undefined||draft.handoff.choice===parsed.data.choice)?{ok:true as const,draft}:{ok:false as const,error:"Another answer was already handed off."};
      if(draft.version!==parsed.data.version)return{ok:false as const,error:"Answers changed in another tab. Review the latest saved comparison first."};
      const fullText=draft.results[parsed.data.source];if(!fullText||workbenchResultError(fullText,draft.prompt))return{ok:false as const,error:"Choose a complete generated answer first."};
      const hooks=draft.input.task==="hooks"?hookCandidates(fullText):[];const hookIndex=parsed.data.choice??(hooks.length===1?hooks[0].index:undefined),hookChoice=hookIndex===undefined?null:hooks.find(row=>row.index===hookIndex)??null;const hookPick=draft.input.task==="hooks"&&hookChoice&&(hooks.length>1||parsed.data.choice!==undefined)?selectedHookAnswer(fullText,hookChoice.index):null;if(draft.input.task==="hooks"&&hooks.length>1&&!hookChoice)return{ok:false as const,error:"Compare the openings and choose one hook before building the full plan."};if(hookPick?.error)return{ok:false as const,error:hookPick.error};if(hookChoice&&hookChecks(hookChoice,draft.input).length)return{ok:false as const,error:hookChecks(hookChoice,draft.input).join(" ")};
      const choices=["ideas","research"].includes(draft.input.task)?creativeDirections(fullText):[],choice=parsed.data.choice===undefined?choices.length===1?choices[0]:undefined:choices.find(row=>row.index===parsed.data.choice);
      if(choices.length>1&&!choice||draft.input.task!=="hooks"&&parsed.data.choice!==undefined&&!choice||draft.input.task==="hooks"&&parsed.data.choice!==undefined&&!hookChoice)return{ok:false as const,error:"Choose one specific direction before handing it to the team."};
      const text=hookPick?.text??choice?.text??fullText;if(repeatedDirectionTitles(text,draft.context.previousDirections).length)return{ok:false as const,error:"This direction repeats an earlier batch. Choose a new one; the previous results are preserved."};
      const[channel]=await tx.select().from(channels).where(and(eq(channels.id,draft.input.channelId),eq(channels.userId,user.id))).for("update");
      if(!channel||channel.updatedAt.toISOString()!==draft.context.channel.dnaUpdatedAt)return{ok:false as const,error:"Channel DNA changed. Start a fresh brief."};
      let projectId=draft.context.project?.id;
      const creative=["ideas","hooks","plan","publish","research"].includes(draft.input.task);
      if(projectId){const[project]=await tx.select().from(projects).where(and(eq(projects.id,projectId),eq(projects.channelId,channel.id))).for("update");
        if(!project||project.revision!==draft.context.project!.revision)return{ok:false as const,error:"This project changed. Review a fresh comparison; it was not overwritten."};
        const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,project.id));
        if(creative&&posts.some(post=>!["draft","failed"].includes(post.status)))return{ok:false as const,error:"Delivery already started. Use a new project for a revised creative brief; the release stays unchanged."};
      }else{const choiceText=["ideas","research"].includes(draft.input.task)?text.slice(0,3000):draft.input.idea;const choiceTitle=choice?.title??text.match(/^###\s+[123]\.\s+(.+)$/m)?.[1]??draft.input.idea;const[created]=await tx.insert(projects).values({channelId:channel.id,title:choiceTitle.slice(0,100),originalIdea:choiceText,stage:"idea",nextAction:"Review your chosen direction"}).returning({id:projects.id});projectId=created.id;
        await tx.insert(artifacts).values({projectId,kind:"idea_brief",revision:1,approved:true,payload:{origin:"ai_comparison",originalIdea:draft.input.idea,creativeContext:{facts:draft.input.facts,duration:draft.input.duration,filming:draft.input.filming,location:draft.input.location,format:draft.input.format,platforms:draft.input.platforms},evidence:[]}});}
      const[latest]=await tx.select({revision:artifacts.revision}).from(artifacts).where(and(eq(artifacts.projectId,projectId),eq(artifacts.kind,"ai_team_brief"))).orderBy(desc(artifacts.revision)).limit(1);
      const artifactId=randomUUID(),selectedText=teamBriefText(draft.input.task,text);
      await tx.insert(artifacts).values({id:artifactId,projectId,kind:"ai_team_brief",revision:(latest?.revision??0)+1,approved:false,payload:{version:1,workbenchId:row.id,task:draft.input.task,source:parsed.data.source,text,comparisonNotes:draft.results.review??null,facts:draft.input.facts,originalIdea:draft.input.idea,duration:draft.input.duration,filming:draft.input.filming,location:draft.input.location,format:draft.input.format,platforms:draft.input.platforms,dnaUpdatedAt:channel.updatedAt.toISOString(),comparison:compareWorkbench(draft.results,draft.input),creatorReviewed:true,...(hookChoice?{hookSelection:{index:hookChoice.index,spoken:hookChoice.spoken,frame:hookChoice.frame,why:hookChoice.why}}:{}),...(draft.input.task==="learn"?{analysisOrigin:{assistant:parsed.data.source==="pro"?(draft.input.assistant??"gemini"):"api",reportedAccount:draft.input.analysisAccount??null,requestedWindow:draft.input.analysisWindow??"28d",savedAt:new Date().toISOString(),accessVerifiedByCreatorCrew:false,providerMetricSnapshot:false}}:{})}});
      if(draft.input.task==="engage"){
        const postIds=await tx.select({id:publications.id}).from(publications).where(eq(publications.projectId,projectId));
        for(const suggestion of (postIds.length?companionReplySuggestions(text,draft.context.savedComments):[])){
          await tx.update(comments).set({replyDraft:suggestion.reply}).where(and(eq(comments.id,suggestion.id),eq(comments.replied,false),sql`${comments.publicationId} in (${sql.join(postIds.map(post=>sql`${post.id}::uuid`),sql`,`)})`,sql`${comments.replyDraft} is null`,sql`not exists (select 1 from jobs where jobs.idempotency_key = ${`reply:${suggestion.id}`} and jobs.status in ('sending','processing','needs_review','confirmed','completed'))`));
        }
      }
      let hasCreatorPlan=false;
      if(["hooks","plan"].includes(draft.input.task)){
        const sources=await tx.select().from(artifacts).where(and(eq(artifacts.projectId,projectId),sql`${artifacts.kind} in ('creator_plan','master_plan','direct_upload_brief')`));
        if(!sources.some(item=>item.kind==="master_plan"||item.kind==="direct_upload_brief")){
          const latestCreator=sources.filter(item=>item.kind==="creator_plan").sort((a,b)=>b.revision-a.revision)[0];
          await tx.insert(artifacts).values({projectId,kind:"creator_plan",revision:(latestCreator?.revision??0)+1,approved:false,payload:creatorPlanFromAnswer(draft,text,hookChoice??undefined,fullText)});hasCreatorPlan=true;
        }
      }
      if(creative){await tx.update(artifacts).set({approved:false}).where(and(eq(artifacts.projectId,projectId),eq(artifacts.kind,"master_plan")));
        await tx.update(projects).set({stage:"plan",revision:sql`${projects.revision}+1`,nextAction:hasCreatorPlan?"Review your opening, story and filming plan":"Review your chosen idea and continue creating",updatedAt:new Date()}).where(eq(projects.id,projectId));}
      const href=workbenchNextHref(draft.input.task,projectId);
      const[updated]=await tx.update(jobs).set({projectId,output:{...row.output,version:draft.version+1,handoff:{projectId,artifactId,href,source:parsed.data.source,...(hookChoice?{choice:hookChoice.index}:choice?{choice:choice.index}:{})},teamContext:selectedText},updatedAt:new Date()}).where(eq(jobs.id,row.id)).returning();
      revalidatePath("/","layout");return{ok:true as const,draft:readWorkbenchDraft(updated)!};
    });
  }catch{return{ok:false,error:"Handoff confirmation was interrupted. Reopen this saved comparison before retrying; do not create another project."};}
}

/** A new private brief only. No model, research provider or public action runs. */
export async function moreAIWorkbenchAction(input:unknown):Promise<DraftResult>{
 const parsed=reference.extend({requestId:z.string().uuid()}).safeParse(input);if(!parsed.success)return {ok:false,error:"Reopen the saved batch before requesting more."};
 try{const user=await identity();if(!user)return {ok:false,error:"Sign in first."};const row=await ownedDraft(user.id,parsed.data.id),parent=row?readWorkbenchDraft(row):null;
  if(!parent||parent.version!==parsed.data.version||!["ideas","research"].includes(parent.input.task))return {ok:false,error:"This batch changed or cannot be continued. Reopen it first."};
  if(!parent.results.pro&&!parent.results.api)return {ok:false,error:"Save the current answer before preparing the next batch."};
  if((parent.context.previousDirections?.length??0)>=9)return {ok:false,error:"This series has ten saved batches. Start a new brief with a different direction; every previous batch stays saved."};
  return await prepareAIWorkbenchAction({input:{...parent.input,continuationOf:parent.id},requestId:parsed.data.requestId});
 }catch{return {ok:false,error:"The next brief could not be confirmed. Retry this same request; your saved answers remain unchanged."};}
}
