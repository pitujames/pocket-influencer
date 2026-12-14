import "server-only";
import {createHash} from "node:crypto";
import {get,del} from "@vercel/blob";
import {and,desc,eq,inArray,sql} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {encryptSecret,decryptSecret} from "@/lib/crypto";
import {cleanupDecision,driveFileUrl,parseDriveMediaPath,mediaPathProject,type StorageUpload} from "@/domain/media-storage";
import {projectMediaPath} from "@/domain/video-renditions";
import {publishingBundle} from "@/domain/publishing-source";
import {hasReleaseApproval} from "@/integrations/release-context";
import {channelDriveToken,driveStorageEnabled} from "./drive-storage";
import {DriveFailure,getDriveFile,newDriveFileId,startDriveUpload,driveUploadOffset,verifyDriveMaster,ensureDriveProjectFolder} from "@/integrations/drive-api";
import {type DriveMaster,reserveDriveEgress} from "@/integrations/drive-media";

async function ownedArchiveSource(userId:string,projectId:string,artifactId:string){
  const [owner]=await db.select({project:projects,channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
  if(!owner)throw new DriveFailure("owner","Project not found in your workspace.");
  const found=await db.select().from(artifacts).where(eq(artifacts.projectId,projectId)),bundle=publishingBundle(found),artifact=found.find(item=>item.id===artifactId);
  const payload=artifact?.payload as {pathname?:unknown;contentType?:unknown}|undefined;
  if(!bundle||!artifact?.approved||!bundle.videos.some(item=>item.video?.id===artifactId)||typeof payload?.pathname!=="string"||parseDriveMediaPath(payload.pathname)||mediaPathProject(payload.pathname)!==projectId||!projectMediaPath(payload.pathname,projectId,artifact.kind==="video_rendition"))throw new DriveFailure("source","Choose a currently attached website video. Existing Drive masters are never copied again.");
  return{...owner,artifactId,sourceId:bundle.source.id,pathname:payload.pathname};
}
export async function archiveWebsiteMaster(userId:string,input:{projectId:string;artifactId:string;retireAfterPublish:boolean}){
  const source=await ownedArchiveSource(userId,input.projectId,input.artifactId),token=await channelDriveToken(source.channelId);
  const idempotencyKey=`drive-archive:${input.projectId}:${createHash("sha256").update(source.pathname).digest("hex")}`;
  const [prior]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,idempotencyKey)).limit(1);
  if(prior?.status==="retiring"&&Date.now()-prior.updatedAt.getTime()<5*60000)return{ok:true,message:"Website retirement is still being confirmed. Refresh its saved state; no second deletion was started."};
  if(prior?.output?.master&&["needs_review","retiring"].includes(prior.status)){
    if(!input.retireAfterPublish){await db.update(jobs).set({input:{...prior.input,retireAfterPublish:false},updatedAt:new Date()}).where(eq(jobs.id,prior.id));return{ok:true,message:"Further retirement is disabled. The verified Drive master remains; the website deletion outcome still needs review."};}
    await db.update(jobs).set({status:"completed",input:{...prior.input,retireAfterPublish:true},error:null,updatedAt:new Date()}).where(eq(jobs.id,prior.id));return retireArchivedWebsiteCopy(prior.id);
  }
  if(prior&&["completed","retired"].includes(prior.status)){
    if(prior.status!=="retired"&&input.retireAfterPublish!==prior.input.retireAfterPublish)await db.update(jobs).set({input:{...prior.input,retireAfterPublish:input.retireAfterPublish},updatedAt:new Date()}).where(eq(jobs.id,prior.id));
    return input.retireAfterPublish?retireArchivedWebsiteCopy(prior.id):{ok:true,message:prior.status==="retired"?"The duplicate website copy was already retired. Drive master and metadata remain.":"Verified Drive master already exists. Further retirement is disabled and the website copy remains; no second master was created."};
  }
  if(prior?.status==="processing"&&Date.now()-prior.updatedAt.getTime()<10*60000)throw new DriveFailure("running","This master is already being archived. Refresh its saved status; do not start a second transfer.");
  const original=await get(source.pathname,{access:"private",useCache:false});
  if(!original||original.statusCode!==200)throw new DriveFailure("missing","The website source could not be read. No Drive master was claimed and nothing was deleted.");
  const contentType=original.blob.contentType;
  if(!["video/mp4","video/quicktime","video/webm"].includes(contentType)||original.blob.size<=0||original.blob.size>2*1024**3){await original.stream.cancel();throw new DriveFailure("source","This source is not a supported complete video up to 2 GB.");}
  const job=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,input.projectId)).for("update");
    await tx.insert(jobs).values({projectId:input.projectId,type:"drive_archive",status:"pending",idempotencyKey,input:{userId,channelId:source.channelId,sourceId:source.sourceId,artifactId:input.artifactId,pathname:source.pathname,permissionId:token.permissionId,size:original.blob.size,contentType,retireAfterPublish:input.retireAfterPublish}}).onConflictDoNothing();
    const [saved]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,idempotencyKey)).for("update");
    if(saved.input.userId!==userId||saved.input.permissionId!==token.permissionId||saved.input.sourceId!==source.sourceId||Number(saved.input.size)!==original.blob.size||saved.attempts>=3)throw new DriveFailure("review","Archive identity, revision or retry allowance needs review. No new copy was started.");
    if(saved.status==="processing"&&Date.now()-saved.updatedAt.getTime()<10*60000)throw new DriveFailure("running","Archive transfer is already running.");
    const [claimed]=await tx.update(jobs).set({status:"processing",attempts:saved.attempts+1,input:{...saved.input,retireAfterPublish:Boolean(saved.input.retireAfterPublish||input.retireAfterPublish)},updatedAt:new Date()}).where(eq(jobs.id,saved.id)).returning();return claimed;
  });
  let state={...job.input};
  try{
    const upload:StorageUpload={projectId:input.projectId,requestId:job.id,name:source.pathname.split("/").at(-1)??"video.mp4",size:original.blob.size,contentType:contentType as StorageUpload["contentType"]};
    const fileId=typeof state.fileId==="string"?state.fileId:await newDriveFileId(token.accessToken);state={...state,fileId};await db.update(jobs).set({input:state,updatedAt:new Date()}).where(eq(jobs.id,job.id));
    let session:string;
    if(typeof state.sealedSession==="string")session=decryptSecret(state.sealedSession);
    else{const folder=await ensureDriveProjectFolder(token.accessToken,source.channelId,input.projectId,source.project.title);session=await startDriveUpload(token.accessToken,fileId,upload,source.channelId,source.sourceId,folder);state={...state,sealedSession:encryptSecret(session)};await db.update(jobs).set({input:state,updatedAt:new Date()}).where(eq(jobs.id,job.id));}
    const position=await driveUploadOffset(token.accessToken,session,upload.size);
    await reserveDriveEgress(upload.size); // conservative app transfer cap also covers archive reads
    const hash=createHash("md5");let bytes=0;
    const digest=async()=>{if(bytes!==upload.size)throw new DriveFailure("truncated","Website source length changed during archive. Nothing was retired.");state={...state,sourceMd5:hash.digest("hex")};await db.update(jobs).set({input:state,updatedAt:new Date()}).where(eq(jobs.id,job.id));};
    const stream=original.stream.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){hash.update(chunk);const before=bytes;bytes+=chunk.byteLength;if(!position.complete&&bytes>position.offset)controller.enqueue(before>=position.offset?chunk:chunk.subarray(position.offset-before));},flush:digest}));
    if(position.complete){for await(const chunk of stream){void chunk;}}
    else{
      const response=await fetch(session,{method:"PUT",headers:{Authorization:`Bearer ${token.accessToken}`,"Content-Type":contentType,"Content-Length":String(upload.size-position.offset),...(position.offset?{"Content-Range":`bytes ${position.offset}-${upload.size-1}/${upload.size}`}:{})},body:stream,duplex:"half",cache:"no-store",signal:AbortSignal.timeout(240000)} as RequestInit&{duplex:"half"});
      if(!response.ok)throw new DriveFailure("transfer","Drive archive transfer was not confirmed. Retry this same source after reviewing its saved state.");
    }
    const file=await getDriveFile(token.accessToken,fileId);
    if(!verifyDriveMaster(file,{fileId,projectId:input.projectId,channelId:source.channelId,sourceId:source.sourceId,size:upload.size,contentType,requestId:job.id})||typeof state.sourceMd5!=="string"||file.md5Checksum!==state.sourceMd5)throw new DriveFailure("checksum","Drive and website checksums do not match. The website source was preserved.");
    const master:DriveMaster={pathname:source.pathname,projectId:input.projectId,channelId:source.channelId,fileId,permissionId:token.permissionId,size:upload.size,md5Checksum:file.md5Checksum,contentType};
    const {sealedSession:discarded,...safe}=state;void discarded;
    await db.update(jobs).set({status:"completed",input:safe,output:{master,url:driveFileUrl(fileId),verifiedAt:new Date().toISOString(),websiteCopy:"retained"},error:null,updatedAt:new Date()}).where(eq(jobs.id,job.id));
    return state.retireAfterPublish?retireArchivedWebsiteCopy(job.id):{ok:true,message:"Drive master verified by size and checksum. Website copy remains until you explicitly enable retirement."};
  }catch(error){await original.stream.cancel().catch(()=>{});await db.update(jobs).set({status:"needs_review",error:"Archive confirmation was interrupted. Website source preserved; inspect and resume this same request.",updatedAt:new Date()}).where(eq(jobs.id,job.id));throw error;}
}
export async function retireArchivedWebsiteCopy(jobId:string){
  const [job]=await db.select().from(jobs).where(and(eq(jobs.id,jobId),eq(jobs.type,"drive_archive"))).limit(1);
  if(!job?.projectId||!job.input.retireAfterPublish||!["completed","retired"].includes(job.status))return{ok:false,message:"No verified retirement policy is ready."};
  if(job.status==="retired")return{ok:true,message:"Website copy already retired; Drive master, metadata and posted links remain."};
  const master=job.output?.master as DriveMaster|undefined;if(!master||master.projectId!==job.projectId||master.pathname!==job.input.pathname||master.channelId!==job.input.channelId||master.permissionId!==job.input.permissionId||master.md5Checksum!==job.input.sourceMd5)return{ok:false,message:"Archive master needs review."};
  const [found,posts,work]=await Promise.all([db.select().from(artifacts).where(eq(artifacts.projectId,job.projectId)),db.select().from(publications).where(eq(publications.projectId,job.projectId)),db.select().from(jobs).where(eq(jobs.projectId,job.projectId))]);
  const bundle=publishingBundle(found),release=found.filter(item=>item.kind==="release_approval"&&item.approved).sort((a,b)=>b.revision-a.revision)[0];
  const destinations=(release?.payload as {destinations?:Array<{platform?:string}>}|undefined)?.destinations;
  const targets=Array.isArray(destinations)?destinations.flatMap(item=>typeof item.platform==="string"?[item.platform]:[]):[];
  const sourceCurrent=Boolean(bundle&&bundle.source.id===job.input.sourceId&&bundle.videos.some(item=>item.video?.id===job.input.artifactId)&&hasReleaseApproval(bundle,found));
  const pending=work.some(item=>["publish_attempt","scheduled_publish","scheduled_release_v1","release_story"].includes(item.type)&&!["completed","confirmed","published","cancelled"].includes(item.status));
  const decision=cleanupDecision({verifiedMaster:sourceCurrent,masterBytes:master.size,sourceBytes:Number(job.input.size),targets,posts,pendingMediaWork:pending});
  if(!decision.ready)return{ok:true,message:`Drive master verified; website copy retained. ${decision.reason}`};
  const token=await channelDriveToken(master.channelId),file=await getDriveFile(token.accessToken,master.fileId);
  if(token.permissionId!==master.permissionId||file.trashed||Number(file.size)!==master.size||file.md5Checksum!==master.md5Checksum||file.mimeType!==master.contentType||file.appProperties?.creatorcrewProject!==job.projectId||file.appProperties.creatorcrewChannel!==master.channelId||file.appProperties.creatorcrewSource!==job.input.sourceId)throw new DriveFailure("master","Drive master changed or is unavailable. Website copy must remain.");
  // Commit a durable deletion claim BEFORE external I/O. A lost confirmation
  // stays 'retiring' for review instead of rolling the claim back to 'completed'.
  const claim=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,job.projectId!)).for("update");
    const [latest]=await tx.select().from(jobs).where(eq(jobs.id,job.id)).for("update");if(latest.status==="retired")return{ok:true,message:"Website copy already retired."};
    if(latest.status!=="completed"||latest.input.retireAfterPublish!==true)return{ok:false,message:"Retirement was disabled or its confirmation needs review; website copy retained."};
    const currentArtifacts=await tx.select().from(artifacts).where(eq(artifacts.projectId,job.projectId!)),currentBundle=publishingBundle(currentArtifacts);
    const currentRelease=currentArtifacts.filter(item=>item.kind==="release_approval"&&item.approved).sort((a,b)=>b.revision-a.revision)[0];
    const currentWork=await tx.select().from(jobs).where(eq(jobs.projectId,job.projectId!));
    if(!currentBundle||currentBundle.source.id!==job.input.sourceId||currentRelease?.id!==release?.id||!hasReleaseApproval(currentBundle,currentArtifacts)||currentWork.some(item=>["publish_attempt","scheduled_publish","scheduled_release_v1","release_story"].includes(item.type)&&!["completed","confirmed","published","cancelled"].includes(item.status)))return{ok:false,message:"Release or delivery state changed; website copy retained."};
    const currentPosts=await tx.select().from(publications).where(eq(publications.projectId,job.projectId!));
    if(!cleanupDecision({verifiedMaster:true,masterBytes:master.size,sourceBytes:Number(job.input.size),targets,posts:currentPosts,pendingMediaWork:false}).ready)return{ok:false,message:"Publication state changed; website copy retained."};
    const other=await tx.select({id:artifacts.id}).from(artifacts).where(and(sql`${artifacts.projectId} <> ${job.projectId}`,sql`${artifacts.payload}->>'pathname'=${master.pathname}`)).limit(1);if(other.length)return{ok:false,message:"Another project references this website file; keep it until that reference is reviewed."};
    await tx.update(jobs).set({status:"retiring",output:{...job.output,websiteCopy:"needs_review"},updatedAt:new Date()}).where(eq(jobs.id,job.id));return{delete:true as const};
  });
  if(!("delete" in claim))return claim;
  try{await del(master.pathname);await db.update(jobs).set({status:"retired",output:{...job.output,websiteCopy:"retired",retiredAt:new Date().toISOString()},updatedAt:new Date()}).where(eq(jobs.id,job.id));return{ok:true,message:"Duplicate website video retired. Verified Drive master, project details, comments, analytics and posted links remain."};}
  catch{await db.update(jobs).set({status:"needs_review",output:{...job.output,websiteCopy:"needs_review"},error:"Website deletion confirmation is uncertain. Verify the Drive master and source status before a manual retry.",updatedAt:new Date()}).where(eq(jobs.id,job.id));return{ok:false,message:"Cleanup confirmation needs review. No Drive file, project or platform post was deleted."};}
}
export async function retireProjectArchives(projectId:string){
  if(!driveStorageEnabled())return;
  const pending=await db.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,projectId),eq(jobs.type,"drive_archive"),eq(jobs.status,"completed"),sql`${jobs.input}->>'retireAfterPublish'='true'`)).orderBy(desc(jobs.updatedAt)).limit(8);
  for(const row of pending){try{await retireArchivedWebsiteCopy(row.id);}catch{/* Durable completed archive remains reviewable; never fail an already confirmed publication. */}}
}
