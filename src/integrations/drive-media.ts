import "server-only";
import {createHmac,timingSafeEqual} from "node:crypto";
import {and,eq,sql} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,channels,jobs,projects} from "@/db/schema";
import {DRIVE_DAILY_EGRESS_BYTES,parseDriveMediaPath,mediaPathProject,driveFileIdSchema} from "@/domain/media-storage";
import {channelDriveToken,driveStorageEnabled} from "@/data/drive-storage";
import {DriveFailure,getDriveFile,storageBaseUrl} from "./drive-api";

export type DriveMaster={pathname:string;projectId:string;channelId:string;fileId:string;permissionId:string;size:number;md5Checksum:string;contentType:string};
export async function driveMasterForPath(pathname:string):Promise<DriveMaster|null>{
  const parsed=parseDriveMediaPath(pathname);
  if(!parsed){
    const projectId=mediaPathProject(pathname);if(!projectId||!driveStorageEnabled())return null;
    const [binding]=await db.select({output:jobs.output,projectId:projects.id,channelId:channels.id}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(jobs.type,"drive_archive"),eq(projects.id,projectId),sql`${jobs.input}->>'pathname'=${pathname}`,sql`${jobs.output}->'master' IS NOT NULL`)).limit(1);
    const master=binding?.output?.master as DriveMaster|undefined;
    if(!binding||!master)return null;
    if(master.pathname!==pathname||master.projectId!==projectId||master.channelId!==binding.channelId||!driveFileIdSchema.safeParse(master.fileId).success||!master.permissionId||!Number.isSafeInteger(master.size)||master.size<=0||!/^[a-f0-9]{32}$/i.test(master.md5Checksum))throw new DriveFailure("source","The archived master binding needs review.");
    return master;
  }
  if(!driveStorageEnabled())throw new DriveFailure("disabled","Drive media storage is currently paused.");
  const [row]=await db.select({project:projects,channelId:channels.id,payload:artifacts.payload}).from(artifacts).innerJoin(projects,eq(projects.id,artifacts.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(projects.id,parsed.projectId),eq(artifacts.approved,true),sql`${artifacts.payload}->>'pathname'=${pathname}`)).limit(1);
  const payload=row?.payload as {drive?:{fileId?:string;permissionId?:string;size?:number;md5Checksum?:string};contentType?:string}|undefined;
  if(!row||payload?.drive?.fileId!==parsed.fileId||!payload.drive.permissionId||!Number.isSafeInteger(payload.drive.size)||!payload.drive.size||!/^[a-f0-9]{32}$/i.test(payload.drive.md5Checksum??""))throw new DriveFailure("source","This Drive master is not attached to an approved video source.");
  return{pathname,projectId:parsed.projectId,channelId:row.channelId,fileId:parsed.fileId,permissionId:payload.drive.permissionId,size:payload.drive.size,md5Checksum:payload.drive.md5Checksum!,contentType:payload.contentType??"video/mp4"};
}
function signingKey(){const key=process.env.BETTER_AUTH_SECRET;if(!key||key.length<32)throw new DriveFailure("setup","Media signing is not configured.");return key;}
function signature(pathname:string,expires:number){return createHmac("sha256",signingKey()).update(`creatorcrew-drive-media-v1\n${pathname}\n${expires}`).digest("base64url");}
export function signedDriveMediaUrl(pathname:string,now=Date.now()){
  if(!mediaPathProject(pathname))throw new DriveFailure("source","Invalid Drive media source.");
  const expires=Math.floor(now/1000)+7200,url=new URL("/api/storage/media",storageBaseUrl());url.search=new URLSearchParams({path:pathname,expires:String(expires),signature:signature(pathname,expires)}).toString();return url.toString();
}
export function validDriveMediaTicket(pathname:string,expires:string|null,provided:string|null,now=Date.now()){
  const expiry=Number(expires);if(!mediaPathProject(pathname)||!Number.isSafeInteger(expiry)||expiry<=Math.floor(now/1000)||expiry>Math.floor(now/1000)+7200||!provided||!/^[A-Za-z0-9_-]{43}$/.test(provided))return false;
  try{const expected=Buffer.from(signature(pathname,expiry)),actual=Buffer.from(provided);return expected.length===actual.length&&timingSafeEqual(expected,actual);}catch{return false;}
}
export function mediaByteRange(value:string|null,size:number){
  if(!value)return{start:0,end:size-1,bytes:size};
  const match=value.match(/^bytes=(\d*)-(\d*)$/);if(!match||(!match[1]&&!match[2]))return null;
  const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2])),end=match[1]?(match[2]?Math.min(size-1,Number(match[2])):size-1):size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return null;return{start,end,bytes:end-start+1};
}
export async function reserveDriveEgress(bytes:number){
  if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>DRIVE_DAILY_EGRESS_BYTES)throw new DriveFailure("budget","This media request exceeds the app’s no-overage transfer budget.");
  const date=new Date().toISOString().slice(0,10),idempotencyKey=`drive-egress:${date}`;
  await db.transaction(async tx=>{
    await tx.insert(jobs).values({type:"drive_egress_budget",status:"active",idempotencyKey,input:{date,limit:DRIVE_DAILY_EGRESS_BYTES},output:{reservedBytes:0}}).onConflictDoNothing();
    const [row]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,idempotencyKey)).for("update");const used=Number(row.output?.reservedBytes);
    if(!Number.isSafeInteger(used)||used<0||used+bytes>DRIVE_DAILY_EGRESS_BYTES)throw new DriveFailure("budget","Today’s app Drive-transfer allowance is exhausted. Wait for the next UTC day or open your master directly in Drive. No paid fallback runs.");
    await tx.update(jobs).set({output:{reservedBytes:used+bytes},updatedAt:new Date()}).where(eq(jobs.id,row.id));
  });
}
export async function readDriveMaster(master:DriveMaster,range:string|null=null){
  const requested=mediaByteRange(range,master.size);if(!requested)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${master.size}`,"Cache-Control":"private, no-store"}});
  const token=await channelDriveToken(master.channelId);if(token.permissionId!==master.permissionId)throw new DriveFailure("identity","The reviewed video belongs to a different storage account.");
  const file=await getDriveFile(token.accessToken,master.fileId);
  if(file.trashed||Number(file.size)!==master.size||file.md5Checksum!==master.md5Checksum||file.mimeType!==master.contentType||file.appProperties?.creatorcrewProject!==master.projectId||file.appProperties.creatorcrewChannel!==master.channelId)throw new DriveFailure("changed","The Drive master changed after review or is unavailable. Nothing was sent; upload and review a new version.");
  await reserveDriveEgress(requested.bytes);
  const response=await fetch(`https://www.googleapis.com/drive/v3/files/${master.fileId}?alt=media`,{headers:{Authorization:`Bearer ${token.accessToken}`,...(range?{Range:`bytes=${requested.start}-${requested.end}`}:{})},cache:"no-store",signal:AbortSignal.timeout(240000)});
  if(![200,206].includes(response.status)||!response.body)throw new DriveFailure("download","Drive did not return the reviewed video. No alternate video was substituted.");
  const length=Number(response.headers.get("content-length"));if(range&&response.status!==206||!Number.isSafeInteger(length)||length!==requested.bytes){await response.body.cancel();throw new DriveFailure("download","Drive returned an unexpected video range or length. The transfer was stopped.");}
  const headers=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Type":master.contentType,"Content-Length":String(length),"Accept-Ranges":"bytes"});if(range)headers.set("Content-Range",`bytes ${requested.start}-${requested.end}/${master.size}`);
  return new Response(response.body,{status:range?206:200,headers});
}
