"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db, databaseConfigured } from "@/db/client";
import { aiConnections, artifacts, channels, projects } from "@/db/schema";
import { masterPlanSchema } from "@/domain/plan-schema";
import { isAIProvider } from "@/ai/providers";
import { currentUser } from "@/lib/current-user";
import { decryptSecret } from "@/lib/crypto";
import { buildCrewPlan } from "@/crew/team";
import { loadCrewMemory } from "@/crew/memory";
import { savePlanRevision } from "@/data/plan-revisions";
import {planIdeaContext} from "@/domain/idea-handoff";
import {aiFailureMessage,classifyAIFailure} from "@/ai/failures";
import {withGenerationLease} from "@/data/generation-lease";
import {loadProjectTeamBrief} from "@/data/ai-workbench";
export async function alignCrewAction(input: unknown) {
  const parsed=z.object({projectId:z.string().uuid(),artifactId:z.string().uuid()}).safeParse(input);
  if(!parsed.success||!databaseConfigured)return{ok:false,error:"Choose a saved project."};
  const user=await currentUser();if(!user)return{ok:false,error:"Sign in first."};
  const [owned]=await db.select({project:projects,dna:channels.dna}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).limit(1);
  if(!owned)return{ok:false,error:"Project was not found."};
  const [latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.revision)).limit(1);
  const plan=masterPlanSchema.safeParse(latest?.payload);if(!plan.success||!latest)return{ok:false,error:"Build your story plan first."};
  if(latest.id!==parsed.data.artifactId)return{ok:false,error:"This plan changed in another tab. Refresh before building the team brief."};
  const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect your AI Brain first."};
  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease({userId:user.id,scope:`project:${owned.project.id}`,task:"crew",projectId:owned.project.id,expectedRevision:owned.project.revision,blockAfterDelivery:true},async()=>{
  const brain=selectedBrain;
  try{
    const [brief]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"idea_brief"))).orderBy(desc(artifacts.revision)).limit(1);
    const idea=[planIdeaContext(owned.project.originalIdea,brief?.payload&&typeof brief.payload==="object"&&"candidate" in brief.payload?brief.payload.candidate:null),await loadProjectTeamBrief(user.id,owned.project.id)].filter(Boolean).join("\n\n");
    const memory=await loadCrewMemory(user.id,owned.project.channelId);
    const crew=await buildCrewPlan({signal:AbortSignal.timeout(240_000),provider:brain.provider,key:decryptSecret(brain.encryptedKey),model:brain.model,dna:owned.dna,idea,plan:plan.data,memory});
    const id=randomUUID();
    const saved=await savePlanRevision({projectId:owned.project.id,expectedRevision:owned.project.revision,artifactId:id,plan:{...plan.data,crew,teamPending:false,packages:plan.data.packages.map(item=>({...item,sourceArtifactId:id}))},nextAction:crew.manager.nextMove});
    revalidatePath("/","layout");return saved;
  }catch(error){const quality=error instanceof Error&&/^(Team handoff did not align|Team quality review exceeded)/.test(error.message);console.error("Team handoff failed",{reason:quality?error.message.slice(0,1600):error instanceof Error?error.name:"unknown",kind:quality?"quality":classifyAIFailure(error)});return{ok:false,error:`${quality?"The specialist review needs another pass. Your saved plan is safe.":aiFailureMessage(error)} Refresh and retry the team brief only.`};}
  });
}
