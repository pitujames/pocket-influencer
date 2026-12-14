"use server";

import { and,eq } from "drizzle-orm";
import { z } from "zod";
import { isAIProvider } from "@/ai/providers";
import { db,databaseConfigured } from "@/db/client";
import { aiConnections,channels,jobs } from "@/db/schema";
import { researchContexts } from "@/integrations/research-contexts";
import { decryptSecret } from "@/lib/crypto";
import { currentUser } from "@/lib/current-user";
import { collectRadarEvidence } from "@/radar/research";
import { materializeDirection } from "@/domain/reviewed-direction";
import { randomUUID } from "node:crypto";
import { isCredentialAIError,isTemporaryAIError,isUnavailableQuotaError,runRadarTeam } from "@/radar/team";
import { researchSources } from "@/research/registry";
import {loadChosenAILessons} from "@/data/ai-workbench";
import { loadCrewMemory,loadPublishedEpisodes, memoryPrompt } from "@/crew/memory";
import {episodeContinuityPrompt} from "@/domain/episode-continuity";
import { isPeopleLedFoodShow } from "@/radar/producer";
import type {ShootBrief} from "@/domain/idea-quality";
import {episodeFailureMessage} from "@/domain/episode-generation-error";
import {withGenerationLease} from "@/data/generation-lease";

const inputSchema=z.object({idea:z.string().trim().min(15,"Thoda aur context do—place, person ya situation likho.").max(2000)});
export type IdeaDirection={jobId:string;candidateId:string;idea:string;hook:string;participant:string;location:string;game:string;stake:string;payoff:string;whyNow:string;shootBrief?:ShootBrief};
export type IdeaLabResult={ok:true;directions:IdeaDirection[]}|{ok:false;error:string};

export async function shapeOwnIdeaAction(input:unknown):Promise<IdeaLabResult>{
  const signal=AbortSignal.timeout(205_000);
  const parsed=inputSchema.safeParse(input);if(!parsed.success)return{ok:false,error:parsed.error.issues[0]?.message??"Check your idea."};
  if(!databaseConfigured)return{ok:false,error:"Workspace storage is unavailable."};
  const user=await currentUser();if(!user)return{ok:false,error:"Sign in so your crew can use your Channel DNA."};
  const[channel]=await db.select().from(channels).where(eq(channels.userId,user.id)).limit(1);if(!channel)return{ok:false,error:"Save Channel DNA first."};
  const[brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))return {ok:false,error:"Connect AI Brain to create and review a fresh direction."};
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<IdeaLabResult>({userId:user.id,scope:`channel:${channel.id}`,task:"idea_lab"},async()=>{
  const brain=selectedBrain;
  try{
    const contexts=await researchContexts(user.id,channel.id);
    const research=await collectRadarEvidence({dna:channel.dna,contexts,sources:researchSources,perSourceLimit:6,totalLimit:30});
    const [memory,episodes]=await Promise.all([loadCrewMemory(user.id,channel.id),loadPublishedEpisodes(user.id,channel.id)]);
    const learningContext=memoryPrompt(memory)+"\n"+episodeContinuityPrompt(episodes)+"\n"+await loadChosenAILessons(user.id,channel.id);
    const result=await runRadarTeam({signal,provider:brain.provider,apiKey:decryptSecret(brain.encryptedKey),selectedModel:brain.model,dna:channel.dna,evidence:research.evidence,seedIdea:parsed.data.idea,learningContext});
    signal.throwIfAborted();
    const candidates=result.candidates.slice(0,3).map(item=>materializeDirection(item,research.evidence));
    if(!candidates.length)return{ok:false,error:"No direction passed review yet. Your original idea is still here."};
    const [saved]=await db.insert(jobs).values({type:"idea_lab",status:"completed",idempotencyKey:`idea-lab:${user.id}:${randomUUID()}`,input:{userId:user.id,channelId:channel.id,originalIdea:parsed.data.idea,dnaUpdatedAt:channel.updatedAt.toISOString()},output:{candidates,evidence:research.evidence}}).returning({id:jobs.id});
    return{ok:true,directions:candidates.map(item=>({jobId:saved.id,candidateId:item.id,idea:item.idea,hook:item.hook??"",participant:item.participant??"",location:item.location??"",game:item.game??item.angle??"",stake:item.stake??"",payoff:item.payoff??"",whyNow:item.whyNow,shootBrief:item.shootBrief}))};
  }catch(error){
    if(isCredentialAIError(error))return{ok:false,error:"AI Brain key was rejected. Update it in settings."};
    if(isUnavailableQuotaError(error))return{ok:false,error:"Is model ke liye connected API project ka quota zero hai. Provider console mein billing/model access check karo, ya available quota wala model use karo. Tumhara idea safe hai."};
    if(isTemporaryAIError(error))return{ok:false,error:"Your provider is temporarily unavailable. Your idea is safe; try again later."};
    const episodeMessage=episodeFailureMessage(error);if(episodeMessage)return{ok:false,error:episodeMessage};
    if(isPeopleLedFoodShow(channel.dna))return{ok:false,error:"Is situation ke liye abhi koi challenge creator review pass nahi kar paya. Tumhara idea safe hai—thoda aur context do ya retry karo."};
    console.error("Idea Lab quality error",{name:error instanceof Error?error.name:"unknown"});return{ok:false,error:"No direction passed review yet. Your original idea is still here."};
  }
  });
}
