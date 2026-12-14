import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects,evidence} from "@/db/schema";
import {findingBatchSchema,nicheFindingSchema,findingIdeaText,type SavedNicheFinding} from "@/domain/niche-discovery";
import {z} from "zod";

export async function loadDiscoveryForOwner(userId:string){
  if(!databaseConfigured||!userId)return null;
  const [channel]=await db.select().from(channels).where(eq(channels.userId,userId)).orderBy(desc(channels.updatedAt)).limit(1);
  if(!channel)return null;
  const [rows,sources]=await Promise.all([
    db.select().from(jobs).where(and(eq(jobs.type,"niche_finding"),eq(jobs.status,"completed"),sql`${jobs.input}->>'channelId'=${channel.id}`,sql`${jobs.input}->>'userId'=${userId}`)).orderBy(desc(jobs.createdAt)).limit(120),
    db.select({id:evidence.id,payload:evidence.payload,expiresAt:evidence.expiresAt}).from(evidence).where(eq(evidence.channelId,channel.id)).orderBy(desc(evidence.createdAt)).limit(24),
  ]);
  const findings=rows.flatMap(row=>{const parsed=nicheFindingSchema.safeParse(row.output?.finding);return parsed.success?[{id:row.id,savedAt:row.createdAt.toISOString(),finding:parsed.data,projectId:row.projectId??undefined,dnaChanged:row.input.dnaUpdatedAt!==channel.updatedAt.toISOString()}]:[];});
  return {channel:{id:channel.id,name:channel.name,niche:channel.dna.niche,audience:channel.dna.audience,languages:channel.dna.languages,regions:channel.dna.regions,updatedAt:channel.updatedAt.toISOString()},findings,sources:sources.map(source=>({...source,expiresAt:source.expiresAt?.toISOString()??null})),limit:120};
}

export async function saveFindingBatchForOwner(userId:string,input:unknown){
  const parsed=findingBatchSchema.safeParse(input);
  if(!databaseConfigured||!userId||!parsed.success)return {ok:false as const,error:parsed.success?"Sign in first.":parsed.error.issues[0]?.message??"Check your findings."};
  const value=parsed.data;
  return db.transaction(async tx=>{
    const [channel]=await tx.select().from(channels).where(and(eq(channels.id,value.channelId),eq(channels.userId,userId))).for("update");
    if(!channel)return {ok:false as const,error:"Channel unavailable in your workspace."};
    const key=`niche-import:${channel.id}:${value.requestId}`;
    const [prior]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
    const fingerprint=JSON.stringify({dnaUpdatedAt:value.dnaUpdatedAt,findings:value.findings});
    if(prior){if(prior.input.fingerprint!==fingerprint)return {ok:false as const,error:"This retry changed. Use a new request for different findings."};return {ok:true as const,count:value.findings.length,duplicate:true};}
    if(channel.updatedAt.toISOString()!==value.dnaUpdatedAt)return {ok:false as const,error:"Channel DNA changed. Refresh and recheck the findings before importing."};
    for(const [index,finding] of value.findings.entries())await tx.insert(jobs).values({type:"niche_finding",status:"completed",idempotencyKey:`${key}:${index}`,input:{userId,channelId:channel.id,dnaUpdatedAt:value.dnaUpdatedAt},output:{finding}});
    await tx.insert(jobs).values({type:"niche_import",status:"completed",idempotencyKey:key,input:{userId,channelId:channel.id,fingerprint},output:{count:value.findings.length}});
    return {ok:true as const,count:value.findings.length,duplicate:false};
  });
}

export async function useFindingForOwner(userId:string,input:unknown){
  const parsed=z.object({id:z.string().uuid(),channelId:z.string().uuid()}).strict().safeParse(input);
  if(!databaseConfigured||!userId||!parsed.success)return {ok:false as const,error:"Sign in and choose a saved finding."};
  return db.transaction(async tx=>{
    const [channel]=await tx.select().from(channels).where(and(eq(channels.id,parsed.data.channelId),eq(channels.userId,userId))).for("update");
    if(!channel)return {ok:false as const,error:"Channel unavailable."};
    const [row]=await tx.select().from(jobs).where(and(eq(jobs.id,parsed.data.id),eq(jobs.type,"niche_finding"),sql`${jobs.input}->>'channelId'=${channel.id}`,sql`${jobs.input}->>'userId'=${userId}`)).for("update");
    if(!row)return {ok:false as const,error:"Finding unavailable in this channel."};
    if(row.projectId)return {ok:true as const,projectId:row.projectId,duplicate:true};
    const result=nicheFindingSchema.safeParse(row.output?.finding);
    if(!result.success)return {ok:false as const,error:"This saved finding needs inspection; it has not been overwritten."};
    if(row.input.dnaUpdatedAt!==channel.updatedAt.toISOString())return {ok:false as const,error:"Your DNA changed. Import a newly reviewed adaptation before making a project."};
    if(result.data.adaptation.length<15)return {ok:false as const,error:"Add an original, shootable adaptation before turning this reference into your idea."};
    const [project]=await tx.insert(projects).values({channelId:channel.id,title:result.data.title,originalIdea:findingIdeaText(result.data),stage:"idea",nextAction:"Review the original adaptation, then build your plan"}).returning();
    await tx.insert(artifacts).values({projectId:project.id,kind:"idea_brief",revision:1,approved:false,payload:{origin:"niche_discovery",dna:channel.dna,evidence:[],reference:result.data,referenceNotice:"Creator-supplied observations, not verified fresh research or filmed facts; reach explanations are hypotheses."}});
    await tx.update(jobs).set({projectId:project.id,updatedAt:new Date()}).where(eq(jobs.id,row.id));
    return {ok:true as const,projectId:project.id,duplicate:false};
  });
}
