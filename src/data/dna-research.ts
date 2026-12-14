import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs,platformConnections} from "@/db/schema";
import {dnaResearchSchema} from "@/domain/channel-intelligence";
import {googleConnection} from "@/integrations/google";
import {findNicheVideos} from "@/research/niche-youtube";
import {filterDNAResearch} from "@/domain/research-relevance";

export async function loadDNAResearchForOwner(userId:string,channelId:string){
  if(!databaseConfigured)return null;
  const [channel]=await db.select({id:channels.id,dna:channels.dna,updatedAt:channels.updatedAt,ownCreatorId:platformConnections.externalAccountId}).from(channels).leftJoin(platformConnections,and(eq(platformConnections.channelId,channels.id),eq(platformConnections.platform,"youtube"))).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).limit(1);
  if(!channel)return null;
  const rows=await db.select({status:jobs.status,output:jobs.output,error:jobs.error,createdAt:jobs.createdAt}).from(jobs)
    .where(and(eq(jobs.type,"dna_research"),sql`${jobs.input}->>'channelId'=${channelId}`,sql`${jobs.input}->>'userId'=${userId}`)).orderBy(desc(jobs.createdAt)).limit(12);
  const latest=rows[0];
  const saved=rows.flatMap(row=>{const parsed=dnaResearchSchema.safeParse(row.output?.research);return parsed.success?[filterDNAResearch(parsed.data,channel.dna,channel.ownCreatorId)]:[];})[0]??null;
  return {research:saved,dnaChanged:Boolean(saved&&saved.dnaUpdatedAt!==channel.updatedAt.toISOString()),stale:Boolean(saved&&Date.now()-Date.parse(saved.capturedAt)>86_400_000),
    status:latest?.status??"not_run",error:latest?.status==="failed"?latest.error:null,attemptedAt:latest?.createdAt.toISOString()??null};
}

export async function refreshDNAResearchForOwner(userId:string,channelId:string){
  if(!databaseConfigured)return {ok:false as const,error:"Database unavailable; saved research is unchanged."};
  const claim=await db.transaction(async tx=>{
    const [channel]=await tx.select().from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).for("update");
    if(!channel)return {ok:false as const,error:"Channel not found in your workspace."};
    const [last]=await tx.select().from(jobs).where(and(eq(jobs.type,"dna_research"),sql`${jobs.input}->>'channelId'=${channelId}`,sql`${jobs.input}->>'userId'=${userId}`)).orderBy(desc(jobs.createdAt)).limit(1);
    if(last&&Date.now()-last.createdAt.getTime()<15*60_000)return {ok:false as const,error:last.status==="completed"?"Research is already saved. Refresh again after 15 minutes to protect your existing YouTube allowance.":last.status==="running"?"Research is in progress. Refresh the page shortly; do not start another run.":"The last research check failed. Review its reason below; another run is available after 15 minutes."};
    const [job]=await tx.insert(jobs).values({type:"dna_research",status:"running",idempotencyKey:`dna-research:${channelId}:${Math.floor(Date.now()/900_000)}`,input:{userId,channelId,dnaUpdatedAt:channel.updatedAt.toISOString()},attempts:1}).returning({id:jobs.id});
    return {ok:true as const,channel,jobId:job.id};
  });
  if(!claim.ok)return claim;
  try{
    const google=await googleConnection(userId);
    if(!google?.hasYouTube||!google.accessToken)throw new Error("Connect the existing YouTube account for public research. No API key, billing or paid fallback was activated.");
    const [connection]=await db.select({externalAccountId:platformConnections.externalAccountId}).from(platformConnections).where(and(eq(platformConnections.channelId,channelId),eq(platformConnections.platform,"youtube"))).limit(1);
    const research=await findNicheVideos({channelId,dna:claim.channel.dna,dnaUpdatedAt:claim.channel.updatedAt.toISOString(),accessToken:google.accessToken,ownCreatorId:connection?.externalAccountId});
    return await db.transaction(async tx=>{
      const [current]=await tx.select({updatedAt:channels.updatedAt}).from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).for("update");
      if(!current||current.updatedAt.toISOString()!==research.dnaUpdatedAt){
        await tx.update(jobs).set({status:"failed",error:"Channel DNA changed during research. Refresh from the new DNA; the old results were not activated.",updatedAt:new Date()}).where(eq(jobs.id,claim.jobId));
        return {ok:false as const,error:"Channel DNA changed during research; no results were activated."};
      }
      await tx.update(jobs).set({status:"completed",output:{research,modelCalls:0,provider:"youtube_data_api",approved:false},updatedAt:new Date()}).where(eq(jobs.id,claim.jobId));
      return {ok:true as const,message:`${research.videos.length} public video reference${research.videos.length===1?"":"s"} saved from your DNA. No AI, paid research, posts or messages. Titles/counts are not a video-content review.`};
    });
  }catch(error){
    const message=error instanceof Error&&/^(Existing YouTube|YouTube research|Connect the existing)/.test(error.message)?error.message:"Research could not finish. Previous references are preserved; no paid fallback or public action ran.";
    await db.update(jobs).set({status:"failed",error:message,updatedAt:new Date()}).where(eq(jobs.id,claim.jobId));
    return {ok:false as const,error:message};
  }
}
