import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db} from "@/db/client";
import {channels,jobs} from "@/db/schema";
import {researchContexts} from "@/integrations/research-contexts";
import {instagramSource,facebookSource,threadsSource} from "@/research/connected";
import {connectedResearchSchema,validReferenceUrl,safeResearchText,type ConnectedResearch} from "@/domain/research-coverage";
import {CREATOR_PLATFORMS} from "@/domain/creator-options";
export async function loadConnectedResearch(userId:string,channelId:string,dnaUpdatedAt:string){
 const [row]=await db.select({output:jobs.output}).from(jobs).where(and(eq(jobs.type,"connected_reference_sync"),eq(jobs.status,"completed"),sql`${jobs.input}->>'userId'=${userId}`,sql`${jobs.input}->>'channelId'=${channelId}`)).orderBy(desc(jobs.updatedAt)).limit(1);
 const parsed=connectedResearchSchema.safeParse(row?.output?.research);return parsed.success&&parsed.data.channelId===channelId&&parsed.data.dnaUpdatedAt===dnaUpdatedAt?parsed.data:null;
}
/** Explicitly requested free existing Meta reads only. Never calls X/paid search/AI. */
export async function refreshConnectedResearch(userId:string,channelId:string){
 const claim=await db.transaction(async tx=>{const[channel]=await tx.select().from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).for("update");if(!channel)return null;
  const[last]=await tx.select({createdAt:jobs.createdAt}).from(jobs).where(and(eq(jobs.type,"connected_reference_sync"),sql`${jobs.input}->>'userId'=${userId}`,sql`${jobs.input}->>'channelId'=${channelId}`)).orderBy(desc(jobs.createdAt)).limit(1);
  if(last&&Date.now()-last.createdAt.getTime()<900_000)return {cooldown:true as const};
  const[job]=await tx.insert(jobs).values({type:"connected_reference_sync",status:"running",idempotencyKey:`connected-reference:${channelId}:${Math.floor(Date.now()/900_000)}`,input:{userId,channelId,dnaUpdatedAt:channel.updatedAt.toISOString()},attempts:1}).returning({id:jobs.id});return {channel,id:job.id,cooldown:false as const};
 });
 if(!claim)return {ok:false as const,error:"Channel unavailable in your workspace."};if(claim.cooldown)return {ok:false as const,error:"A connected-reference check ran in the last 15 minutes. Saved sources remain available."};
 let stage="connections";
 try{const contexts=await researchContexts(userId,channelId,["instagram","facebook","threads"]),checkedAt=new Date().toISOString();
  stage="sources";
  const results=await Promise.allSettled([instagramSource,facebookSource,threadsSource].map(async source=>{const context=contexts[source.platform];if(!context?.accessToken)return {platform:source.platform,rows:[],missing:true};return {platform:source.platform,rows:await source.search({dna:claim.channel.dna,limit:12,...context}),missing:false};}));
  stage="normalize";const references:ConnectedResearch["references"]=[],coverage:ConnectedResearch["coverage"]=[];
  for(const[index,platform] of (["instagram","facebook","threads"] as const).entries()){
   const result=results[index];if(result.status==="rejected"){coverage.push({platform,status:"failed",reason:"The existing account source could not be read. No permissions or paid fallback were activated."});continue;}
   const found=result.value.rows.slice(0,12).flatMap(row=>{const url=validReferenceUrl(row.url,platform);return url?[{url,title:safeResearchText(row.title,300),platform,scope:row.signalType==="public_trend"?"public_reference" as const:"own_account_history" as const,capturedAt:checkedAt,excerpt:safeResearchText(row.excerpt??"",600)}]:[];});references.push(...found);
   const scope=found.some(row=>row.scope==="public_reference")?"public_reference":found.length?"own_account_history":result.value.missing?"unavailable":"no_results";
   coverage.push({platform,status:scope,reason:scope==="public_reference"?"Public keyword references returned; video format and outlier baselines still need inspection.":scope==="own_account_history"?"Only your connected account's posts were returned. These are history signals, not competitor niche/outlier discovery.":result.value.missing?"No readable existing connection. Review Accounts; no new grant was requested.":"No supported direct post links returned by this source."});
  }
  for(const platform of CREATOR_PLATFORMS.filter(p=>!["instagram","facebook","threads"].includes(p)))coverage.push({platform,status:"unavailable",reason:platform==="youtube"?"YouTube DNA references are collected separately with Find videos from my DNA.":"No verified free public source is activated here. Use supported research in your own assistant or add a direct reference."});
  stage="validate";const research=connectedResearchSchema.parse({channelId,dnaUpdatedAt:claim.channel.updatedAt.toISOString(),checkedAt,references:[...new Map(references.map(row=>[row.url,row])).values()],coverage});
  const[current]=await db.select({updatedAt:channels.updatedAt}).from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).limit(1);if(!current||current.updatedAt.toISOString()!==research.dnaUpdatedAt)throw new Error("stale_dna");
  stage="save";await db.update(jobs).set({status:"completed",output:{research,modelCalls:0,publicActions:0},updatedAt:new Date()}).where(eq(jobs.id,claim.id));return {ok:true as const,message:`${research.references.length} connected references saved. Coverage below separates public references from your own history. No AI or public action ran.`};
 }catch{const reason=stage==="connections"?"Existing account reads could not be prepared. Review Accounts before retrying after the cooldown.":stage==="validate"?"Source payload or channel-revision validation failed. Earlier saved research is unchanged.":stage==="save"?"The source result could not be saved. Check saved status before another attempt.":"Source results could not be read safely. Earlier saved research is unchanged.";await db.update(jobs).set({status:"failed",output:{diagnostic:{stage},modelCalls:0,publicActions:0},error:reason,updatedAt:new Date()}).where(eq(jobs.id,claim.id));return {ok:false as const,error:`${reason} No paid fallback or public action ran.`};}
}
