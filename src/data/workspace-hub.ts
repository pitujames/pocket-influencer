import "server-only";
import {and,asc,desc,eq,inArray,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {accounts,aiConnections,channels,platformConnections,projects,publications} from "@/db/schema";
import {loadReleaseCalendar} from "./release-calendar";
import {loadChannelIntelligence} from "./channel-intelligence";
import {commentSchedulerStatus} from "@/automation/comment-scheduler";
import {scheduleAccessStatus} from "@/automation/schedule-access";
import {hasGoogleScope} from "@/domain/google-scopes";
import type {WorkspaceSection} from "@/domain/workspace-sections";

/** Navigation read model. No encrypted credentials, provider requests or mutations. */
export async function loadWorkspaceHub(userId:string,section:WorkspaceSection,projectId?:string,channelId?:string){
  if(!databaseConfigured)return {available:false as const};
  try{
    const owned=await db.select({id:channels.id,name:channels.name,niche:channels.dna,updatedAt:channels.updatedAt}).from(channels).where(eq(channels.userId,userId)).orderBy(desc(channels.updatedAt));
    let selectedChannel=channelId;
    if(projectId){
      const [project]=await db.select({channelId:projects.channelId}).from(projects).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(projects.id,projectId),eq(channels.userId,userId))).limit(1);
      if(!project||channelId&&project.channelId!==channelId)return {missing:true as const};
      selectedChannel=project.channelId;
    }
    const channel=selectedChannel?owned.find(row=>row.id===selectedChannel):owned[0];
    if(selectedChannel&&!channel)return {missing:true as const};
    if(!channel)return {empty:true as const};
    const needsHealth=section==="publishing",needsMetrics=["connections","growth"].includes(section),needsCalendar=["connections","publishing","growth"].includes(section);
    const [choices,connections,google,api,comments,posting,analytics,calendar]=await Promise.all([
      db.select({id:projects.id,title:projects.title,stage:projects.stage,updatedAt:projects.updatedAt}).from(projects).where(eq(projects.channelId,channel.id)).orderBy(desc(projects.updatedAt)).limit(100),
      section==="connections"?db.select({platform:platformConnections.platform,status:platformConnections.status,verifiedAt:platformConnections.verifiedAt,scopes:platformConnections.scopes}).from(platformConnections).where(eq(platformConnections.channelId,channel.id)):Promise.resolve([]),
      section==="connections"?db.select({scope:accounts.scope,updatedAt:accounts.updatedAt}).from(accounts).where(and(eq(accounts.userId,userId),eq(accounts.providerId,"google"))).limit(1):Promise.resolve([]),
      section==="connections"?db.select({provider:aiConnections.provider,model:aiConnections.model,verifiedAt:aiConnections.verifiedAt}).from(aiConnections).where(and(eq(aiConnections.userId,userId),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1):Promise.resolve([]),
      needsHealth?commentSchedulerStatus(channel.id):Promise.resolve(null),
      needsHealth?scheduleAccessStatus(channel.id):Promise.resolve(null),
      needsMetrics?loadChannelIntelligence(userId,channel.id):Promise.resolve(null),
      needsCalendar?loadReleaseCalendar(userId,channel.id):Promise.resolve([]),
    ]);
    // A selected older project must remain resolvable even outside the recent list.
    if(projectId&&!choices.some(row=>row.id===projectId)){
      const [selected]=await db.select({id:projects.id,title:projects.title,stage:projects.stage,updatedAt:projects.updatedAt}).from(projects).where(and(eq(projects.id,projectId),eq(projects.channelId,channel.id))).limit(1);
      if(selected)choices.push(selected);
    }
    return {available:true as const,channel:{id:channel.id,name:channel.name,niche:channel.niche.niche},channels:owned.map(row=>({id:row.id,name:row.name})),projectId,
      projects:choices.map(row=>({...row,updatedAt:row.updatedAt.toISOString()})),
      connections:connections.map(row=>({...row,verifiedAt:row.verifiedAt?.toISOString()??null})),
      google:{connected:["youtube.readonly","youtube.upload","youtube.force-ssl"].every(scope=>hasGoogleScope(google[0]?.scope,`https://www.googleapis.com/auth/${scope}`)),analytics:hasGoogleScope(google[0]?.scope,"https://www.googleapis.com/auth/yt-analytics.readonly"),checkedAt:google[0]?.updatedAt?.toISOString()??null},
      api:api[0]?{...api[0],verifiedAt:api[0].verifiedAt?.toISOString()??null}:null,
      workers:{comments,posting},analytics,calendar,checkedAt:new Date().toISOString()};
  }catch{return {available:false as const};}
}
export type WorkspaceHubData=Extract<Awaited<ReturnType<typeof loadWorkspaceHub>>,{available:true}>;
