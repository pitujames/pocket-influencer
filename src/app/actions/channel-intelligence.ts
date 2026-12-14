"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {loadChannelIntelligence} from "@/data/channel-intelligence";
import {refreshDNAResearchForOwner} from "@/data/dna-research";
import {syncAnalyticsAction} from "./insights";
import {db} from "@/db/client";
import {channels,jobs} from "@/db/schema";
import {and,desc,eq,sql} from "drizzle-orm";
const inputSchema=z.object({channelId:z.string().uuid()}).strict();
export async function refreshDNAResearchAction(input:unknown){
  const user=await currentUser(),parsed=inputSchema.safeParse(input);
  if(!user||!parsed.success)return {ok:false as const,error:"Sign in and select your channel."};
  const result=await refreshDNAResearchForOwner(user.id,parsed.data.channelId);
  revalidatePath("/discover");return result;
}
export async function refreshChannelAnalyticsAction(input:unknown){
  const user=await currentUser(),parsed=inputSchema.safeParse(input);
  if(!user||!parsed.success)return {ok:false as const,error:"Sign in and select your channel."};
  const data=await loadChannelIntelligence(user.id,parsed.data.channelId);
  if(!data)return {ok:false as const,error:"Channel not found in your workspace."};
  if(!data.refreshProjects.length)return {ok:false as const,error:"No confirmed published videos are available to sync. Native audience reports may still be viewed through the links below."};
  const claim=await db.transaction(async tx=>{
    const [owned]=await tx.select({id:channels.id}).from(channels).where(and(eq(channels.id,data.channel.id),eq(channels.userId,user.id))).for("update");
    if(!owned)return {ok:false as const,error:"Channel unavailable."};
    const [last]=await tx.select({createdAt:jobs.createdAt}).from(jobs).where(and(eq(jobs.type,"channel_analytics_refresh"),sql`${jobs.input}->>'channelId'=${owned.id}`,sql`${jobs.input}->>'userId'=${user.id}`)).orderBy(desc(jobs.createdAt)).limit(1);
    if(last&&Date.now()-last.createdAt.getTime()<15*60_000)return {ok:false as const,error:"An analytics refresh was started within the last 15 minutes. Inspect the saved results before requesting more provider allowance."};
    const [job]=await tx.insert(jobs).values({type:"channel_analytics_refresh",status:"running",idempotencyKey:`channel-analytics:${owned.id}:${Math.floor(Date.now()/900_000)}`,input:{userId:user.id,channelId:owned.id},attempts:1}).returning({id:jobs.id});
    return {ok:true as const,id:job.id};
  });
  if(!claim.ok)return claim;
  try{
    const results=[];
    for(const projectId of data.refreshProjects)results.push(await syncAnalyticsAction({projectId,includeAI:false}));
    const passed=results.filter(result=>result.ok).length;
    await db.update(jobs).set({status:passed?"completed":"failed",output:{completed:passed,attempted:results.length,modelCalls:0,publicActions:0},updatedAt:new Date()}).where(eq(jobs.id,claim.id));
    revalidatePath("/analytics");revalidatePath("/workspace/connections");revalidatePath("/settings/readiness");revalidatePath("/learn");revalidatePath("/publish");
    return {ok:passed>0,message:`${passed}/${results.length} recent project syncs returned metrics. Platform-specific results appear below. No model request, public reply or account-permission change ran.`};
  }catch{
    await db.update(jobs).set({status:"failed",error:"Channel refresh was interrupted. Inspect each video's saved sync status; no paid fallback or public action ran.",updatedAt:new Date()}).where(eq(jobs.id,claim.id));
    return {ok:false as const,error:"Refresh was interrupted. Partial saved results are preserved. Inspect video sync status before another run."};
  }
}
