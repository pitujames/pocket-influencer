"use server";
import {and,desc,eq,sql} from "drizzle-orm";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {editableCreatorPlan,creatorPlanFieldsSchema,creatorPlanSchema,creatorPlanMissing,creatorPlanReview} from "@/domain/creator-plan";
import {mediaChangesLocked} from "@/domain/video-renditions";
const inputSchema=z.object({projectId:z.string().uuid(),artifactId:z.string().uuid(),fields:creatorPlanFieldsSchema,reviewed:z.literal(true)}).strict();
export async function approveCreatorPlanAction(input:unknown){const parsed=inputSchema.safeParse(input),user=await currentUser();if(!databaseConfigured||!user||!parsed.success)return{ok:false as const,error:"Sign in, review your plan and confirm the facts first."};
 const missing=creatorPlanMissing(parsed.data.fields);if(missing.length)return{ok:false as const,error:`Add these sections before shooting: ${missing.join(", ")}.`};
 try{return await db.transaction(async tx=>{
  const[owned]=await tx.select({project:projects,dna:channels.dna,dnaUpdatedAt:channels.updatedAt}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,parsed.data.projectId)).for("update");if(!owned)return{ok:false as const,error:"This video is not in your workspace."};
  const[latest]=await tx.select().from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,"creator_plan"))).orderBy(desc(artifacts.revision)).limit(1);
  const previous=creatorPlanSchema.safeParse(latest?.payload);if(!latest||latest.id!==parsed.data.artifactId||!previous.success)return{ok:false as const,error:"This plan changed. Reopen the saved version before approving."};
  if(previous.data.phase==="opening")return{ok:false as const,error:"Build the full plan with this opening before approving a shoot."};const completeMissing=creatorPlanMissing(parsed.data.fields,previous.data.phase==="full"),reviewIssues=previous.data.phase==="full"?creatorPlanReview(parsed.data.fields,previous.data.duration):[];if(completeMissing.length||reviewIssues.length)return{ok:false as const,error:[...completeMissing,...reviewIssues].join(" ")};
  if(previous.data.dnaUpdatedAt!==owned.dnaUpdatedAt.toISOString())return{ok:false as const,error:"Your Channel DNA changed. Create a fresh version before approving."};
  const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,owned.project.id));const work=await tx.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,owned.project.id));if(mediaChangesLocked(posts,work))return{ok:false as const,error:"Delivery has started. This release cannot be replaced."};
  if(latest.approved){if(JSON.stringify(editableCreatorPlan(previous.data))!==JSON.stringify(parsed.data.fields))return{ok:false as const,error:"This plan is already approved. Start a new creative version to change it."};return{ok:true as const,href:`/edit?project=${owned.project.id}`};}
  await tx.update(artifacts).set({payload:{...previous.data,...parsed.data.fields,...(parsed.data.fields.hook!==previous.data.hook?{hookSelection:undefined}:{})},approved:true}).where(eq(artifacts.id,latest.id));
  await tx.update(projects).set({title:parsed.data.fields.title,stage:"edit",revision:sql`${projects.revision}+1`,nextAction:"Shoot your video, then upload the finished edit",updatedAt:new Date()}).where(eq(projects.id,owned.project.id));revalidatePath("/","layout");return{ok:true as const,href:`/edit?project=${owned.project.id}`};
 });}catch{return{ok:false as const,error:"Approval could not be confirmed. Reopen this plan before trying again."};}}
