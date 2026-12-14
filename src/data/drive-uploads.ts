import "server-only";
import {createHash} from "node:crypto";
import {and,desc,eq} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {encryptSecret,decryptSecret} from "@/lib/crypto";
import {driveMediaPath,driveFileUrl,type StorageUpload} from "@/domain/media-storage";
import {mediaChangesLocked} from "@/domain/video-renditions";
import {publishingBundle,publishingSource} from "@/domain/publishing-source";
import {channelDriveToken} from "./drive-storage";
import {DriveFailure,driveAbout,getDriveFile,newDriveFileId,startDriveUpload,driveUploadOffset,verifyDriveMaster,ensureDriveProjectFolder} from "@/integrations/drive-api";

async function projectForUpload(userId:string,projectId:string){
  const [owned]=await db.select({project:projects,channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
  if(!owned)throw new DriveFailure("owner","This video project was not found in your workspace.");return owned;
}
async function writableProject(userId:string,upload:StorageUpload){
  const owned=await projectForUpload(userId,upload.projectId);
  const [found,posts,work]=await Promise.all([db.select().from(artifacts).where(eq(artifacts.projectId,upload.projectId)),db.select({status:publications.status}).from(publications).where(eq(publications.projectId,upload.projectId)),db.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,upload.projectId))]);
  const source=publishingSource(found),bundle=publishingBundle(found);
  if(!source?.approved)throw new DriveFailure("source","Approve this project’s current brief before uploading.");
  if(mediaChangesLocked(posts,work))throw new DriveFailure("locked","Delivery has started. This release’s video versions are locked.");
  if(upload.rendition&&(!bundle?.video||bundle.video.id!==upload.rendition.baseVideoArtifactId||bundle.renditionRevision!==upload.rendition.expectedRevision))throw new DriveFailure("revision","Video versions changed. Refresh before uploading another rendition.");
  return{...owned,sourceId:source.id};
}
function key(projectId:string,requestId:string){return `drive-upload:${projectId}:${requestId}`;}
export async function prepareDriveUpload(userId:string,upload:StorageUpload){
  const context=await writableProject(userId,upload),token=await channelDriveToken(context.channelId);
  const fingerprint=createHash("sha256").update(JSON.stringify(upload)).digest("hex");
  const job=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,upload.projectId)).for("update");
    await tx.insert(jobs).values({projectId:upload.projectId,type:"drive_upload",status:"pending",idempotencyKey:key(upload.projectId,upload.requestId),input:{userId,channelId:context.channelId,sourceId:context.sourceId,permissionId:token.permissionId,fingerprint,upload}}).onConflictDoNothing();
    const [saved]=await tx.select().from(jobs).where(and(eq(jobs.type,"drive_upload"),eq(jobs.idempotencyKey,key(upload.projectId,upload.requestId)))).limit(1);
    if(!saved||saved.input.userId!==userId||saved.input.fingerprint!==fingerprint||saved.input.sourceId!==context.sourceId||saved.input.permissionId!==token.permissionId)throw new DriveFailure("request","This upload request belongs to a different file, revision or storage account. Inspect it before starting a new one.");return saved;
  });
  if(job.status==="completed")return{jobId:job.id,complete:true as const,projectId:upload.projectId};
  if(typeof job.input.sealedSession==="string"){
    const url=decryptSecret(job.input.sealedSession);const position=await driveUploadOffset(token.accessToken,url,upload.size);return{jobId:job.id,...position,sessionUrl:url};
  }
  const [claimed]=await db.update(jobs).set({status:"processing",updatedAt:new Date()}).where(and(eq(jobs.id,job.id),eq(jobs.status,"pending"))).returning({id:jobs.id});
  if(!claimed)throw new DriveFailure("uncertain","Drive session confirmation is pending. Refresh Video storage before starting another upload; the same request will not create a second master.");
  try{
    const about=await driveAbout(token.accessToken);
    if(about.user.permissionId!==token.permissionId)throw new DriveFailure("identity","Drive returned a different storage account.");
    const limit=Number(about.storageQuota.limit),used=Number(about.storageQuota.usage);
    if(Number.isFinite(limit)&&limit>0&&Number.isFinite(used)&&limit-used<upload.size)throw new DriveFailure("storage_full","This Drive account has insufficient available space. No upgrade or paid fallback was started.");
    const fileId=await newDriveFileId(token.accessToken);
    await db.update(jobs).set({input:{...job.input,fileId},updatedAt:new Date()}).where(eq(jobs.id,job.id));
    const folderId=await ensureDriveProjectFolder(token.accessToken,context.channelId,upload.projectId,context.project.title);
    const sessionUrl=await startDriveUpload(token.accessToken,fileId,upload,context.channelId,context.sourceId,folderId);
    await db.update(jobs).set({status:"uploading",input:{...job.input,fileId,sealedSession:encryptSecret(sessionUrl)},updatedAt:new Date()}).where(eq(jobs.id,job.id));
    return{jobId:job.id,complete:false as const,offset:0,sessionUrl};
  }catch(error){await db.update(jobs).set({status:"needs_review",error:"Drive session creation was not fully confirmed. Inspect this request before restarting.",updatedAt:new Date()}).where(eq(jobs.id,job.id));throw error;}
}
export async function completeDriveUpload(userId:string,jobId:string){
  const [job]=await db.select().from(jobs).where(and(eq(jobs.id,jobId),eq(jobs.type,"drive_upload"))).limit(1);
  if(!job?.projectId||job.input.userId!==userId)throw new DriveFailure("owner","Upload request not found.");
  const owned=await projectForUpload(userId,job.projectId);
  if(job.status==="completed")return{ok:true as const,projectId:job.projectId,approved:job.output?.approved===true};
  const upload=job.input.upload as StorageUpload,fileId=job.input.fileId,sourceId=job.input.sourceId;
  if(!upload||typeof fileId!=="string"||typeof sourceId!=="string")throw new DriveFailure("uncertain","The original Drive session was not confirmed. Review storage status.");
  const token=await channelDriveToken(owned.channelId);
  if(token.permissionId!==job.input.permissionId)throw new DriveFailure("identity","This upload belongs to a different storage account.");
  const file=await getDriveFile(token.accessToken,fileId);
  if(!verifyDriveMaster(file,{fileId,projectId:owned.project.id,channelId:owned.channelId,sourceId,size:upload.size,contentType:upload.contentType,requestId:upload.requestId}))throw new DriveFailure("verification","Drive has not confirmed the complete matching video. Nothing was attached or deleted; resume the original upload.");
  return db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,owned.project.id)).for("update");
    const [current]=await tx.select().from(jobs).where(eq(jobs.id,job.id));if(current.status==="completed")return{ok:true as const,projectId:owned.project.id,approved:current.output?.approved===true};
    const found=await tx.select().from(artifacts).where(eq(artifacts.projectId,owned.project.id)),source=publishingSource(found),bundle=publishingBundle(found);
    const posts=await tx.select({status:publications.status}).from(publications).where(eq(publications.projectId,owned.project.id)),work=await tx.select({type:jobs.type,status:jobs.status}).from(jobs).where(eq(jobs.projectId,owned.project.id));
    const approved=source?.id===sourceId&&source.approved&&!mediaChangesLocked(posts,work)&&(!upload.rendition||Boolean(bundle?.video?.id===upload.rendition.baseVideoArtifactId&&bundle.renditionRevision===upload.rendition.expectedRevision));
    const kind=upload.rendition?"video_rendition":"final_video";
    const [previous]=await tx.select({revision:artifacts.revision}).from(artifacts).where(and(eq(artifacts.projectId,owned.project.id),eq(artifacts.kind,kind))).orderBy(desc(artifacts.revision)).limit(1);
    const pathname=driveMediaPath(owned.project.id,fileId,upload.name,Boolean(upload.rendition));
    const payload={url:driveFileUrl(fileId),pathname,contentType:upload.contentType,sourceArtifactId:sourceId,drive:{fileId,permissionId:token.permissionId,size:upload.size,md5Checksum:file.md5Checksum,verifiedAt:new Date().toISOString()},...(upload.rendition?{baseVideoArtifactId:upload.rendition.baseVideoArtifactId,platforms:upload.rendition.platforms,label:upload.rendition.label,mode:"file"}:{}),...(!approved?{bindingError:"Drive master preserved but not activated: source, versions or delivery state changed."}:{})};
    await tx.insert(artifacts).values({projectId:owned.project.id,kind,revision:(previous?.revision??0)+1,payload,approved:Boolean(approved)});
    const {sealedSession:discarded,...safeInput}=current.input;void discarded;
    await tx.update(jobs).set({status:"completed",input:safeInput,output:{fileId,pathname,size:upload.size,md5Checksum:file.md5Checksum,approved:Boolean(approved),confirmedAt:new Date().toISOString()},error:null,updatedAt:new Date()}).where(eq(jobs.id,job.id));
    if(approved)await tx.update(projects).set({stage:"publish",nextAction:"Review publishing copy; the master stays in your Google Drive",updatedAt:new Date()}).where(eq(projects.id,owned.project.id));
    return{ok:true as const,projectId:owned.project.id,approved:Boolean(approved)};
  });
}
