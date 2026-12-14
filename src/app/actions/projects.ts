"use server";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, databaseConfigured } from "@/db/client";
import { artifacts, channels, evidence, jobs, projects, radarRuns } from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { personalIdeaSchema, radarSelectionSchema, type SelectedIdea } from "@/domain/idea-selection";
import { radarArtifactSchema, radarCandidateSchema } from "@/domain/radar";
import {buildIdeaHandoff,selectedDirectionText} from "@/domain/idea-handoff";
import type {SourceEvidence} from "@/domain/contracts";
import {hasFreshEvidence} from "@/domain/evidence-freshness";
import { matchesDNARevision } from "@/domain/dna-revision";
import {needsIdeaReview} from "@/domain/idea-quality";
import {isPeopleLedFoodShow} from "@/domain/content-format";
import {hookInputSchema,hookBundleSchema,inspectHookBundle,hookPlanContext} from "@/domain/hook-studio";

export type ProjectActionResult = { ok: true; projectId: string; project: SelectedIdea } | { ok: false; error: string };

async function saveSelection(userId: string, channelId: string, key: string, input: {
  idea: string; title: string; deadline?: string; sourceKey: string | null; brief: Record<string, unknown>; dnaUpdatedAt?: string;
}): Promise<ProjectActionResult> {
  const project = await db.transaction(async tx => {
    // Serialize retries and simultaneous click/drop requests for this specific selection.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`);
    if (input.dnaUpdatedAt) {
      const [channel] = await tx.select({updatedAt:channels.updatedAt}).from(channels)
        .where(and(eq(channels.id,channelId),eq(channels.userId,userId))).for("update");
      if (!channel || !matchesDNARevision({dnaUpdatedAt:input.dnaUpdatedAt,generatedAt:input.dnaUpdatedAt},channel.updatedAt)) return null;
    }
    const [existing] = await tx.select({ project: projects }).from(jobs)
      .innerJoin(projects, eq(jobs.projectId, projects.id))
      .where(and(eq(jobs.idempotencyKey, key), eq(projects.channelId, channelId))).limit(1);
    if (existing) return existing.project;
    const [created] = await tx.insert(projects).values({
      channelId, title: input.title, originalIdea: input.idea, deadline: input.deadline?new Date(input.deadline):null,
      stage: "idea", nextAction: "Build your hook, story and shoot plan",
    }).returning();
    await tx.insert(artifacts).values({ projectId: created.id, kind: "idea_brief", revision: 1,
      payload: { ...input.brief, sourceKey: input.sourceKey }, approved: true });
    await tx.insert(jobs).values({ projectId: created.id, type: "select_idea", status: "completed",
      idempotencyKey: key, input: { userId }, output: { projectId: created.id } });
    return created;
  });
  if (!project) return {ok:false,error:"Your DNA changed while saving. Refresh the idea with your latest creative rules."};
  revalidatePath("/", "layout");
  return { ok: true, projectId: project.id, project: {
    id: project.id, title: project.title, idea: project.originalIdea, stage: project.stage,
    nextAction: project.nextAction, deadline: project.deadline?.toISOString() ?? null, sourceKey: input.sourceKey,
  } };
}

export async function createOwnIdeaProjectAction(input: unknown): Promise<ProjectActionResult> {
  const parsed = personalIdeaSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your idea." };
  if (!databaseConfigured) return { ok: false, error: "Workspace storage is not available yet." };
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to save your idea." };
    const [channel] = await db.select().from(channels).where(eq(channels.userId, user.id)).limit(1);
    if (!channel) return { ok: false, error: "Save your Channel DNA first." };
    let selectedBrief:Record<string,unknown>|undefined;
    const context=parsed.data.creativeContext;
    let selectedText=context?`${parsed.data.idea}\n\nCreator-provided details: ${context.facts||"No additional facts supplied."}\nVideo length preference: ${context.duration} seconds. Filming: ${context.filming==="solo_phone"?"Just me and my phone":"With a filmer"}.`:parsed.data.idea;
    if(parsed.data.hookDraft){
      const[job]=await db.select().from(jobs).where(and(eq(jobs.id,parsed.data.hookDraft.jobId),eq(jobs.type,"hook_studio"),eq(jobs.status,"completed"))).limit(1);
      if(!job||job.input.userId!==user.id||job.input.channelId!==channel.id)return{ok:false,error:"This hook draft is not in your channel."};
      const creative=hookInputSchema.safeParse(job.input.creative),bundle=hookBundleSchema.safeParse(job.output?.bundle);
      if(!creative.success||!bundle.success||creative.data.idea!==parsed.data.idea||inspectHookBundle(bundle.data,creative.data).length)return{ok:false,error:"This hook does not match your current idea. Reopen the saved hook draft."};
      if(!matchesDNARevision({dnaUpdatedAt:typeof job.input.dnaUpdatedAt==="string"?job.input.dnaUpdatedAt:undefined,generatedAt:job.createdAt.toISOString()},channel.updatedAt))return{ok:false,error:"Your DNA changed after this hook draft. Review a fresh draft before planning."};
      selectedBrief={origin:"hook_studio",originalIdea:creative.data.idea,dna:channel.dna,hookDraft:{jobId:job.id,input:creative.data,bundle:bundle.data,selected:parsed.data.hookDraft.selected},evidence:[]};
      selectedText=hookPlanContext(creative.data,bundle.data,parsed.data.hookDraft.selected);
    }
    if(parsed.data.direction){
      const [job]=await db.select().from(jobs).where(and(eq(jobs.id,parsed.data.direction.jobId),eq(jobs.type,"idea_lab"),eq(jobs.status,"completed"))).limit(1);
      if(!job||job.input.userId!==user.id||job.input.channelId!==channel.id||job.input.originalIdea!==parsed.data.idea)return{ok:false,error:"This direction does not match your current idea. Generate a new direction or clear it."};
      if(!matchesDNARevision({dnaUpdatedAt:typeof job.input.dnaUpdatedAt==="string"?job.input.dnaUpdatedAt:undefined,generatedAt:job.createdAt.toISOString()},channel.updatedAt))return{ok:false,error:"Your DNA changed after this direction was researched. Find a fresh direction or clear it to save your original thought."};
      const candidates=radarCandidateSchema.array().safeParse(job.output?.candidates);
      const candidate=candidates.success?candidates.data.find(item=>item.id===parsed.data.direction!.candidateId):undefined;
      if(!candidate||!Array.isArray(job.output?.evidence))return{ok:false,error:"The reviewed direction could not be found. Generate it again."};
      if(needsIdeaReview(candidate,isPeopleLedFoodShow(channel.dna)))return{ok:false,error:"This direction predates the new shoot-worthy review. Find a fresh direction, or clear it to keep your original thought. Existing projects are unchanged."};
      selectedBrief={origin:"idea_lab",originalIdea:parsed.data.idea,dna:channel.dna,...buildIdeaHandoff(candidate,job.output.evidence as SourceEvidence[])};
      selectedText=selectedDirectionText(parsed.data.idea,candidate);
    }
    return await saveSelection(user.id, channel.id, `idea:${user.id}:${parsed.data.requestId}`, {
      ...parsed.data, idea:selectedText, title: parsed.data.title || parsed.data.idea.slice(0, 80), sourceKey: null,
      dnaUpdatedAt: channel.updatedAt.toISOString(),
      brief: selectedBrief ?? { origin: "personal", dna: channel.dna, evidence: [],...(context?{creativeContext:context}:{}) },
    });
  } catch { return { ok: false, error: "Your idea could not be saved. Please retry; your text is still here." }; }
}

export async function selectRadarIdeaAction(input: unknown): Promise<ProjectActionResult> {
  const parsed = radarSelectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your selection." };
  if (!databaseConfigured) return { ok: false, error: "Workspace storage is not available yet." };
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to save this idea." };
    const [row] = await db.select({ run: radarRuns, channel: channels }).from(radarRuns)
      .innerJoin(channels, and(eq(radarRuns.channelId, channels.id), eq(channels.userId, user.id)))
      .where(eq(radarRuns.id, parsed.data.runId)).limit(1);
    if (!row) return { ok: false, error: "This Radar run is not in your workspace." };
    const validated = radarArtifactSchema.safeParse(row.run.payload);
    if (validated.success && !matchesDNARevision(validated.data,row.channel.updatedAt)) return {ok:false,error:"This idea was researched before your latest DNA. Update Radar first; your existing projects are safe."};
    const candidate = validated.success ? validated.data.candidates.find(item => item.id === parsed.data.candidateId) : null;
    if (!candidate) return { ok: false, error: "That idea is no longer available. Refresh your Radar." };
    if(needsIdeaReview(candidate,isPeopleLedFoodShow(row.channel.dna)))return{ok:false,error:"This saved idea needs the new shoot-worthy review. Update Radar before selecting it; existing projects are unchanged."};
    const sources = candidate.sourceIds.length ? await db.select({ id:evidence.id,payload: evidence.payload,expiresAt:evidence.expiresAt }).from(evidence)
      .where(and(eq(evidence.channelId, row.channel.id), inArray(evidence.id, candidate.sourceIds))) : [];
    if (candidate.origin === "trend_backed" && !sources.length) return { ok: false, error: "This idea's sources are no longer in this workspace. Refresh Radar before selecting it." };
    if(!hasFreshEvidence(candidate.sourceIds,sources,Date.now()))return {ok:false,error:"This idea's evidence has expired or is incomplete. Update Radar before selecting it."};
    const sourceKey = `${row.run.id}:${candidate.id}`;
    const handoff=buildIdeaHandoff(candidate,sources.map(item=>item.payload));
    return await saveSelection(user.id, row.channel.id, `radar:${user.id}:${sourceKey}`, {
      idea: selectedDirectionText(candidate.idea,candidate), title: candidate.idea.slice(0, 120), sourceKey,
      dnaUpdatedAt: row.channel.updatedAt.toISOString(),
      brief: { origin:"radar",dna:row.channel.dna,...handoff,handoff:{...handoff.handoff,opportunityScore:candidate.score,scoreBreakdown:candidate.scoreBreakdown} },
    });
  } catch { return { ok: false, error: "The selection could not be saved. Please try again." }; }
}

export type DeleteProjectResult = { ok: true; projectId: string } | { ok: false; error: string };

export async function deleteProjectAction(projectId: string): Promise<DeleteProjectResult> {
  if (!databaseConfigured) return { ok: false, error: "Workspace storage is not available." };
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "Sign in to manage projects." };
    const [channel] = await db.select({ id: channels.id }).from(channels).where(eq(channels.userId, user.id)).limit(1);
    if (!channel) return { ok: false, error: "Channel not found." };

    const [project] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.channelId, channel.id)))
      .limit(1);

    if (!project) return { ok: false, error: "Project not found or not owned by you." };

    await db.delete(projects).where(and(eq(projects.id, projectId), eq(projects.channelId, channel.id)));

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    return { ok: true, projectId };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Project could not be deleted." };
  }
}
