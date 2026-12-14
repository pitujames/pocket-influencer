import {z} from "zod";
import {renditionUploadSchema} from "./video-renditions";

export const DRIVE_FILE_SCOPE="https://www.googleapis.com/auth/drive.file";
export const MEDIA_MAX_BYTES=2*1024*1024*1024;
export const DRIVE_DAILY_EGRESS_BYTES=5*1024*1024*1024;
export const driveFileIdSchema=z.string().regex(/^[A-Za-z0-9_-]{10,200}$/);
export const storageUploadSchema=z.object({projectId:z.string().uuid(),requestId:z.string().uuid(),name:z.string().trim().min(1).max(180),size:z.number().int().positive().max(MEDIA_MAX_BYTES),contentType:z.enum(["video/mp4","video/quicktime","video/webm"]),rendition:renditionUploadSchema.optional()}).strict();
export type StorageUpload=z.infer<typeof storageUploadSchema>;
export function safeMediaName(name:string){return name.replace(/[^a-zA-Z0-9._-]/g,"-").replace(/^\.+/,"").slice(-180)||"video.mp4";}
export function driveMediaPath(projectId:string,fileId:string,name:string,variant=false){
  z.string().uuid().parse(projectId);driveFileIdSchema.parse(fileId);
  return `${variant?"rendition":"final"}/${projectId}/drive/${fileId}/${safeMediaName(name)}`;
}
export function parseDriveMediaPath(value:unknown){
  if(typeof value!=="string")return null;
  const parts=value.split("/");
  if(parts.length!==5||!["final","rendition"].includes(parts[0])||parts[2]!=="drive"||!z.string().uuid().safeParse(parts[1]).success||!driveFileIdSchema.safeParse(parts[3]).success||safeMediaName(parts[4])!==parts[4])return null;
  return{projectId:parts[1],fileId:parts[3],name:parts[4],variant:parts[0]==="rendition"};
}
export function mediaPathProject(value:unknown){
  const drive=parseDriveMediaPath(value);if(drive)return drive.projectId;
  if(typeof value!=="string")return null;const parts=value.split("/");
  return parts.length===3&&["final","rendition"].includes(parts[0])&&z.string().uuid().safeParse(parts[1]).success&&/^[A-Za-z0-9._-]{1,1024}$/.test(parts[2])&&![".",".."].includes(parts[2])?parts[1]:null;
}
export function driveFileUrl(fileId:string){return `https://drive.google.com/file/d/${driveFileIdSchema.parse(fileId)}/view`;}
export function validatedDriveSessionUrl(value:string){
  const url=new URL(value);
  if(url.protocol!=="https:"||url.hostname!=="www.googleapis.com"||url.pathname!=="/upload/drive/v3/files"||url.username||url.password||url.port||url.hash||url.searchParams.get("uploadType")!=="resumable"||!url.searchParams.get("upload_id"))throw new Error("Drive returned an unsupported upload session.");
  return url.toString();
}
export function sameOriginStorageRequest(request:Request,baseUrl:string){return request.headers.get("origin")===new URL(baseUrl).origin;}
export function cleanupDecision(input:{verifiedMaster:boolean;masterBytes:number;sourceBytes:number;targets:string[];posts:Array<{platform:string;status:string;externalPostId?:string|null;externalUrl?:string|null}>;pendingMediaWork:boolean}){
  if(!input.verifiedMaster||input.masterBytes<=0||input.masterBytes!==input.sourceBytes)return{ready:false,reason:"Verify a complete matching Drive master before removing any website copy."};
  if(!input.targets.length)return{ready:false,reason:"Review the complete intended destination list first."};
  if(input.pendingMediaWork)return{ready:false,reason:"Pending, failed or uncertain media delivery still needs this source."};
  if(input.targets.some(platform=>!input.posts.some(post=>post.platform===platform&&post.status==="published"&&post.externalPostId&&post.externalUrl?.startsWith("https://"))))return{ready:false,reason:"Every intended destination must have a confirmed published receipt and link."};
  return{ready:true,reason:"The Drive master and all intended publication receipts are confirmed. Metadata and posted links will remain."};
}
