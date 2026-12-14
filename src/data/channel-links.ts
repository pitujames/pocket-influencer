import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs} from "@/db/schema";
import {channelLinksSchema,saveChannelLinksSchema,type SavedChannelLinks} from "@/domain/channel-links";

export async function loadChannelLinksForOwner(userId:string,channelId:string){
  if(!databaseConfigured||!userId)return null;
  const [channel]=await db.select({id:channels.id}).from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).limit(1);
  if(!channel)return null;
  const [row]=await db.select().from(jobs).where(and(eq(jobs.type,"channel_public_links"),sql`${jobs.input}->>'channelId'=${channel.id}`,sql`${jobs.input}->>'userId'=${userId}`)).orderBy(desc(jobs.createdAt),desc(jobs.id)).limit(1);
  if(!row)return null;
  const result=channelLinksSchema.safeParse(row.output?.settings);
  return result.success?{id:row.id,savedAt:row.createdAt.toISOString(),settings:result.data} satisfies SavedChannelLinks:null;
}
export async function loadChannelLinksWorkspace(userId:string){
  if(!databaseConfigured||!userId)return null;
  const [channel]=await db.select({id:channels.id,name:channels.name}).from(channels).where(eq(channels.userId,userId)).orderBy(desc(channels.updatedAt)).limit(1);
  return channel?{channel,saved:await loadChannelLinksForOwner(userId,channel.id)}:null;
}
export async function saveChannelLinksForOwner(userId:string,input:unknown){
  const parsed=saveChannelLinksSchema.safeParse(input);
  if(!databaseConfigured||!userId||!parsed.success)return {ok:false as const,error:parsed.success?"Sign in first.":parsed.error.issues[0]?.message??"Check your profile links."};
  const value=parsed.data;
  return db.transaction(async tx=>{
    const [channel]=await tx.select().from(channels).where(and(eq(channels.id,value.channelId),eq(channels.userId,userId))).for("update");
    if(!channel)return {ok:false as const,error:"Channel unavailable in your workspace."};
    const key=`channel-links:${channel.id}:${value.requestId}`;
    const [prior]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);
    if(prior){const previous=channelLinksSchema.safeParse(prior.output?.settings);if(!previous.success||JSON.stringify(previous.data)!==JSON.stringify(value.settings))return {ok:false as const,error:"This retry contains different links. Review and save as a new request."};return {ok:true as const,saved:{id:prior.id,savedAt:prior.createdAt.toISOString(),settings:value.settings}};}
    const [latest]=await tx.select().from(jobs).where(and(eq(jobs.type,"channel_public_links"),sql`${jobs.input}->>'channelId'=${channel.id}`,sql`${jobs.input}->>'userId'=${userId}`)).orderBy(desc(jobs.createdAt),desc(jobs.id)).limit(1);
    if(latest&&!channelLinksSchema.safeParse(latest.output?.settings).success)return {ok:false as const,error:"The saved profile record needs inspection. It has not been overwritten."};
    if((latest?.id??null)!==value.expectedId)return {ok:false as const,error:"Profile links changed in another tab. Refresh before saving."};
    const [row]=await tx.insert(jobs).values({type:"channel_public_links",status:"completed",idempotencyKey:key,createdAt:new Date(Math.max(Date.now(),(latest?.createdAt.getTime()??0)+1)),input:{userId,channelId:channel.id},output:{settings:value.settings}}).returning();
    return {ok:true as const,saved:{id:row.id,savedAt:row.createdAt.toISOString(),settings:value.settings} satisfies SavedChannelLinks};
  });
}
