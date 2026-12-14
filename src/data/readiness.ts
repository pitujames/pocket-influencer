import "server-only";
import {and,count,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {accounts,aiConnections,channels,jobs,performanceSnapshots,projects,publications,platformConnections} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {loadOwnedWorkerReadiness} from "@/data/worker-readiness";
import {readReleasePreflight} from "@/domain/release-preflight";
import {unresolvedDeliveryJobs,unresolvedMainPosts} from "@/data/delivery-health";
import {meetsRuntimeBaseline} from "@/domain/runtime-baseline";
import {subscriptionMode} from "@/assistant/state";
import {hasGoogleScope} from "@/domain/google-scopes";

/** Stored evidence only: never decrypts keys, refreshes tokens, generates or sends. */
export async function loadReadiness(){
  const user=await currentUser();if(!user)return null;
  if(!databaseConfigured)return {available:false as const};
  try{
    const [brains,google,connections,workers,attention,snapshots,preflight,postAttention,nativeMode,attentionItems]=await Promise.all([
      db.select({provider:aiConnections.provider,model:aiConnections.model}).from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1),
      db.select({scope:accounts.scope}).from(accounts).where(and(eq(accounts.userId,user.id),eq(accounts.providerId,"google"))).limit(1),
      db.select({platform:platformConnections.platform,status:platformConnections.status,scopes:platformConnections.scopes}).from(platformConnections).innerJoin(channels,eq(channels.id,platformConnections.channelId)).where(eq(channels.userId,user.id)),
      loadOwnedWorkerReadiness(user.id),
      db.select({status:jobs.status,count:count()}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(channels.userId,user.id),unresolvedDeliveryJobs())).groupBy(jobs.status),
      db.select({projectId:projects.id,title:projects.title,capturedAt:performanceSnapshots.capturedAt,sourceStatus:performanceSnapshots.sourceStatus}).from(performanceSnapshots).innerJoin(publications,eq(publications.id,performanceSnapshots.publicationId)).innerJoin(projects,eq(projects.id,publications.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(channels.userId,user.id),eq(publications.platform,"youtube"))).orderBy(desc(performanceSnapshots.capturedAt)).limit(40),
      db.select({status:jobs.status,output:jobs.output}).from(jobs).where(eq(jobs.idempotencyKey,`release-preflight:${user.id}`)).limit(1),
      db.select({status:publications.status,count:count()}).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(channels.userId,user.id),unresolvedMainPosts())).groupBy(publications.status),
      subscriptionMode(user.id),
      db.select({id:jobs.id,projectId:projects.id,title:projects.title,type:jobs.type,status:jobs.status,updatedAt:jobs.updatedAt,platform:sql<string|null>`coalesce(${jobs.input}->>'platform',${jobs.output}->>'platform')`}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(channels.userId,user.id),unresolvedDeliveryJobs())).orderBy(desc(jobs.updatedAt)).limit(12),
    ]);
    const instagram=connections.find(item=>item.platform==="instagram");
    const latestByProject=[...new Map([...snapshots].reverse().map(row=>[row.projectId,row])).values()].sort((a,b)=>b.capturedAt.getTime()-a.capturedAt.getTime());
    return {available:true as const,checkedAt:new Date().toISOString(),brain:brains[0]??null,nativeMode,
      runtime:{node:process.version,undici:process.versions.undici??"unavailable",baselineMet:meetsRuntimeBaseline(process.version)},
      analyticsPermission:hasGoogleScope(google[0]?.scope,"https://www.googleapis.com/auth/yt-analytics.readonly"),
      analytics:latestByProject.map(row=>({...row,capturedAt:row.capturedAt.toISOString()})),
      workers,
      instagramConnected:instagram?.status==="connected",storyEnabled:process.env.CREATOR_ENABLE_STORY_PUBLISHING==="true",
      messagesEnabled:process.env.CREATOR_ENABLE_REQUESTED_DMS==="true",messagingPermission:Boolean(instagram?.scopes.includes("instagram_business_manage_messages")),
      webhookConfigured:Boolean(process.env.INSTAGRAM_APP_SECRET&&process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN),attention,
      storage:{enabled:process.env.CREATOR_DRIVE_MEDIA_ENABLED==="true",connected:connections.some(item=>item.platform==="google_drive"&&item.status==="connected")},
      attentionItems:attentionItems.map(item=>({...item,updatedAt:item.updatedAt.toISOString()})),postAttention,preflight:preflight[0]?.status==="completed"?readReleasePreflight(preflight[0].output):null};
  }catch{return {available:false as const};}
}
