import "server-only";import {isProjectId} from "@/domain/project-id";
import { and,desc,eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { artifacts,channels,platformConnections,projects,publications,jobs } from "@/db/schema";
import { SCHEDULE_JOB } from "@/domain/scheduled-release";
import { masterPlanSchema } from "@/domain/plan-schema";
import { currentUser } from "@/lib/current-user";
import { googleConnection } from "@/integrations/google";
import { mediaMatchesPlan } from "@/domain/media-approval";
import { publishingBundle } from "@/domain/publishing-source";
import {destinationSummary} from "@/domain/video-renditions";
import {loadChannelLinksForOwner} from "@/data/channel-links";
import {subscriptionMode} from "@/assistant/state";

export async function loadPublishWorkspace(projectId?:string){
  if(!databaseConfigured||!isProjectId(projectId))return null;
  const user=await currentUser();if(!user)return null;
  const[row]=await db.select({project:projects,channelId:channels.id}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).where(eq(projects.id,projectId)).limit(1);
  if(!row)return null;
  const[found,savedConnections,posts,google,scheduleRows]=await Promise.all([
    db.select().from(artifacts).where(eq(artifacts.projectId,projectId)).orderBy(desc(artifacts.revision)),
    db.select({platform:platformConnections.platform,status:platformConnections.status}).from(platformConnections).where(eq(platformConnections.channelId,row.channelId)),
    db.select({platform:publications.platform,status:publications.status,externalUrl:publications.externalUrl,error:publications.error,scheduledFor:publications.scheduledFor}).from(publications).where(eq(publications.projectId,projectId)),googleConnection(user.id),
    db.select().from(jobs).where(and(eq(jobs.projectId,projectId),eq(jobs.type,SCHEDULE_JOB))).orderBy(desc(jobs.createdAt))
  ]);
  const bundle=publishingBundle(found);
  const master=bundle?.source;
  const video=found.find(item=>item.kind==="final_video"&&mediaMatchesPlan(item,master));
  const cover=found.find(item=>item.kind==="pinterest_cover"&&mediaMatchesPlan(item,master));
  const parsed=master?.approved?masterPlanSchema.safeParse(master.payload):null;
  const coverPath=cover?.payload&&"pathname" in cover.payload&&typeof cover.payload.pathname==="string"?cover.payload.pathname:null;
  const connections=[{platform:"youtube",status:google?.accessToken&&google.scope.includes("youtube.upload")?"connected":"not_connected"},...savedConnections.filter(item=>item.platform!=="youtube")];
  const [officialLinks,nativeMode]=await Promise.all([loadChannelLinksForOwner(user.id,row.channelId),subscriptionMode(user.id)]);
  const schedules=scheduleRows.filter((item,index,all)=>index===all.findIndex(other=>other.input.platform===item.input.platform)).flatMap(item=>typeof item.input.publishAt==="string"&&typeof item.input.readyBy==="string"?[{id:item.id,platform:String(item.input.platform),status:item.status,publishAt:item.input.publishAt,readyBy:item.input.readyBy,readyAt:typeof item.output?.readyAt==="string"?item.output.readyAt:null,checkedAt:typeof item.output?.lastCheckedAt==="string"?item.output.lastCheckedAt:null,receiptKind:(item.output?.receipt as {kind?:string}|undefined)?.kind??null,error:item.error,readyDeadlineMissed:item.output?.readyDeadlineMissed===true}]:[]);
  return{project:row.project,schedules,officialLinks:officialLinks?.settings??null,nativeMode,plan:bundle?.plan??null,master:bundle?.master??null,sourceId:master?.id,videoId:video?.id,copyId:bundle?.copyId??null,reviewed:bundle?.reviewed??false,direct:Boolean(bundle?.direct),video:video?.payload??null,platformVideos:bundle?.videos.map(item=>({platform:item.platform,video:item.video?.payload??null,variant:item.variant}))??[],mediaDestinations:bundle?destinationSummary(bundle.videos):[],mediaRevision:bundle?.renditionRevision??0,pinterestCoverPathname:coverPath,connections,publications:posts};
}
