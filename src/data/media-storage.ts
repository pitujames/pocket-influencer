import "server-only";
import {and,desc,eq} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,channels,projects,publications,jobs} from "@/db/schema";
import {storageConnectionView,ownedStorageChannel} from "./drive-storage";
import {driveFileUrl,parseDriveMediaPath,driveFileIdSchema} from "@/domain/media-storage";
import {driveCallbackUrl} from "@/integrations/drive-api";
export async function loadMediaStorage(userId:string,projectId?:string,channelId?:string){
  const ownedChannels=await db.select({id:channels.id,name:channels.name}).from(channels).where(eq(channels.userId,userId));
  let selectedChannel=channelId;
  if(projectId){const [owned]=await db.select({channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);if(!owned)return null;selectedChannel=owned.channelId;}
  const channel=await ownedStorageChannel(userId,selectedChannel);if(!channel)return null;
  const [connection,choices]=await Promise.all([storageConnectionView(userId,channel.id),db.select({id:projects.id,title:projects.title}).from(projects).where(eq(projects.channelId,channel.id)).orderBy(desc(projects.updatedAt)).limit(100)]);
  if(!connection)return null;
  const selected=projectId?choices.find(item=>item.id===projectId):choices[0];
  const [found,posts,archives]=selected?await Promise.all([db.select().from(artifacts).where(and(eq(artifacts.projectId,selected.id),eq(artifacts.approved,true))).orderBy(desc(artifacts.revision)),db.select({platform:publications.platform,status:publications.status,url:publications.externalUrl}).from(publications).where(eq(publications.projectId,selected.id)),db.select({status:jobs.status,input:jobs.input,output:jobs.output,error:jobs.error}).from(jobs).where(and(eq(jobs.projectId,selected.id),eq(jobs.type,"drive_archive")))]):[[],[],[]];
  const seen=new Set<string>();
  const files=found.filter(item=>["final_video","video_rendition"].includes(item.kind)).flatMap(item=>{
    const payload=item.payload as {pathname?:unknown;drive?:{size?:number}};if(typeof payload.pathname!=="string"||seen.has(payload.pathname))return[];seen.add(payload.pathname);
    const drive=parseDriveMediaPath(payload.pathname),archive=archives.find(row=>row.input.artifactId===item.id&&row.input.pathname===payload.pathname);
    const saved=archive?.output?.master as {fileId?:string;size?:number}|undefined,verified=driveFileIdSchema.safeParse(saved?.fileId).success;
    return[{id:item.id,name:payload.pathname.split("/").at(-1)??"Video",provider:drive||verified?"drive" as const:"blob" as const,origin:drive?"drive" as const:"blob" as const,masterUrl:drive?driveFileUrl(drive.fileId):verified?driveFileUrl(saved!.fileId!):null,size:typeof payload.drive?.size==="number"?payload.drive.size:verified?saved?.size??null:null,archiveState:archive?.status??null,websiteCopy:drive?"none":archive?.output?.websiteCopy==="retired"?"retired":archive?.output?.websiteCopy==="needs_review"?"needs review":"retained",retireAfterPublish:archive?.input.retireAfterPublish===true,archiveError:archive?.error??null}];
  });
  return{connection,channels:ownedChannels,projects:choices,project:selected??null,files,posts,callbackUrl:driveCallbackUrl()};
}
