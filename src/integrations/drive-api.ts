import "server-only";
import {DRIVE_FILE_SCOPE,driveFileIdSchema,validatedDriveSessionUrl,type StorageUpload} from "@/domain/media-storage";

const api="https://www.googleapis.com/drive/v3";
export type DriveToken={accessToken:string;refreshToken?:string;expiresAt:string};
export type DriveAbout={user:{emailAddress:string;displayName?:string;permissionId:string};storageQuota:{limit?:string;usage?:string;usageInDrive?:string}};
export type DriveFile={id:string;name:string;mimeType:string;size?:string;md5Checksum?:string;trashed?:boolean;appProperties?:Record<string,string>};
export class DriveFailure extends Error{constructor(public code:string,message:string){super(message);}}
export function driveFailureMessage(error:unknown){return error instanceof DriveFailure?error.message:"Drive could not confirm this operation. Your existing video is preserved; inspect its saved status before retrying.";}
async function json(response:Response){
  if(!response.ok){
    const value=await response.json().catch(()=>({})) as {error?:{errors?:Array<{reason?:string}>;status?:string}};
    const reason=value.error?.errors?.[0]?.reason??value.error?.status;
    if(reason==="accessNotConfigured"||reason==="SERVICE_DISABLED")throw new DriveFailure("service_disabled","Google Drive API is not enabled for this app. App-owner setup is required; do not enable billing.");
    if(reason==="storageQuotaExceeded")throw new DriveFailure("storage_full","This Google Drive has no room for this video. Free space or choose your storage account; no upgrade or paid fallback will run.");
    if(response.status===401)throw new DriveFailure("expired","Reconnect this same Drive account to restore access. Existing master files remain in Drive.");
    if(response.status===403)throw new DriveFailure("permission","Drive permission or quota is unavailable. Check the connected account; no broader permission or billing is activated automatically.");
    if(response.status===429)throw new DriveFailure("quota","Drive is rate limited. Wait before retrying; CreatorCrew will not buy extra quota.");
    if(response.status===404)throw new DriveFailure("missing","This app-owned Drive file is not available in the connected account.");
    throw new DriveFailure("provider","Drive did not confirm this request. Refresh the saved status before retrying.");
  }
  return response.json();
}
export function driveOAuthUrl(state:string,challenge:string){
  if(!process.env.GOOGLE_CLIENT_ID)throw new DriveFailure("setup","Google app credentials are not configured.");
  const url=new URL("https://accounts.google.com/o/oauth2/v2/auth");url.search=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:driveCallbackUrl(),response_type:"code",scope:DRIVE_FILE_SCOPE,access_type:"offline",prompt:"select_account consent",state,code_challenge:challenge,code_challenge_method:"S256"}).toString();return url.toString();
}
export function storageBaseUrl(){return new URL(process.env.BETTER_AUTH_URL??"https://creatorcrew-studio.vercel.app").origin;}
export function driveCallbackUrl(){return `${storageBaseUrl()}/api/storage/drive/callback`;}
export async function exchangeDriveCode(code:string,verifier:string):Promise<DriveToken>{
  const value=await json(await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:process.env.GOOGLE_CLIENT_ID??"",client_secret:process.env.GOOGLE_CLIENT_SECRET??"",redirect_uri:driveCallbackUrl(),grant_type:"authorization_code",code_verifier:verifier}),cache:"no-store",signal:AbortSignal.timeout(15000)}));
  if(typeof value.access_token!=="string"||typeof value.scope!=="string"||!value.scope.split(" ").includes(DRIVE_FILE_SCOPE))throw new DriveFailure("scope","Google did not grant the app-file Drive permission. No storage account was connected.");
  return{accessToken:value.access_token,refreshToken:typeof value.refresh_token==="string"?value.refresh_token:undefined,expiresAt:new Date(Date.now()+Math.min(Number(value.expires_in)||3600,86400)*1000).toISOString()};
}
export async function refreshDriveToken(refreshToken:string):Promise<DriveToken>{
  const value=await json(await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({refresh_token:refreshToken,client_id:process.env.GOOGLE_CLIENT_ID??"",client_secret:process.env.GOOGLE_CLIENT_SECRET??"",grant_type:"refresh_token"}),cache:"no-store",signal:AbortSignal.timeout(15000)}));
  if(typeof value.access_token!=="string")throw new DriveFailure("expired","Drive sign-in needs to be renewed.");
  return{accessToken:value.access_token,refreshToken,expiresAt:new Date(Date.now()+Math.min(Number(value.expires_in)||3600,86400)*1000).toISOString()};
}
export async function driveAbout(accessToken:string):Promise<DriveAbout>{
  const value=await json(await fetch(`${api}/about?fields=user(emailAddress,displayName,permissionId),storageQuota(limit,usage,usageInDrive)`,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12000)}));
  if(!value.user?.emailAddress||!value.user?.permissionId)throw new DriveFailure("identity","Drive did not confirm the storage account identity.");return value;
}
export async function newDriveFileId(accessToken:string){
  const value=await json(await fetch(`${api}/files/generateIds?count=1&space=drive&fields=ids`,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12000)}));return driveFileIdSchema.parse(value.ids?.[0]);
}
export async function getDriveFile(accessToken:string,fileId:string):Promise<DriveFile>{
  const id=driveFileIdSchema.parse(fileId);return json(await fetch(`${api}/files/${id}?fields=id,name,mimeType,size,md5Checksum,trashed,appProperties`,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12000)}));
}
export async function ensureDriveProjectFolder(accessToken:string,channelId:string,projectId:string,title:string){
  const query=new URLSearchParams({q:`trashed = false and mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='creatorcrewProject' and value='${projectId}' } and appProperties has { key='creatorcrewChannel' and value='${channelId}' }`,spaces:"drive",pageSize:"2",fields:"files(id)"});
  const found=await json(await fetch(`${api}/files?${query}`,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12000)}));
  if(found.files?.[0]?.id)return driveFileIdSchema.parse(found.files[0].id);
  const created=await json(await fetch(`${api}/files?fields=id`,{method:"POST",headers:{Authorization:`Bearer ${accessToken}`,"Content-Type":"application/json"},body:JSON.stringify({name:`CreatorCrew · ${title.slice(0,120)}`,mimeType:"application/vnd.google-apps.folder",appProperties:{creatorcrewProject:projectId,creatorcrewChannel:channelId,creatorcrewRole:"master_folder"}}),cache:"no-store",signal:AbortSignal.timeout(12000)}));return driveFileIdSchema.parse(created.id);
}
export async function startDriveUpload(accessToken:string,fileId:string,upload:StorageUpload,channelId:string,sourceId:string,folderId?:string){
  driveFileIdSchema.parse(fileId);
  const response=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id",{method:"POST",headers:{Authorization:`Bearer ${accessToken}`,"Content-Type":"application/json; charset=UTF-8","X-Upload-Content-Type":upload.contentType,"X-Upload-Content-Length":String(upload.size)},body:JSON.stringify({id:fileId,name:upload.name,mimeType:upload.contentType,...(folderId?{parents:[driveFileIdSchema.parse(folderId)]}:{}),appProperties:{creatorcrewProject:upload.projectId,creatorcrewChannel:channelId,creatorcrewSource:sourceId,creatorcrewUpload:upload.requestId}}),cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!response.ok)await json(response);
  const uri=response.headers.get("location");if(!uri)throw new DriveFailure("session","Drive did not return an upload session. Inspect saved status before retrying.");return validatedDriveSessionUrl(uri);
}
export async function driveUploadOffset(accessToken:string,sessionUrl:string,size:number){
  const response=await fetch(validatedDriveSessionUrl(sessionUrl),{method:"PUT",headers:{Authorization:`Bearer ${accessToken}`,"Content-Length":"0","Content-Range":`bytes */${size}`},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(response.status===200||response.status===201)return{complete:true,offset:size};
  if(response.status!==308){await json(response);throw new DriveFailure("session","Drive upload status was not confirmed.");}
  const range=response.headers.get("range"),match=range?.match(/^bytes=0-(\d+)$/);const offset=match?Number(match[1])+1:0;
  if(!Number.isSafeInteger(offset)||offset>size)throw new DriveFailure("session","Drive returned an invalid upload position.");return{complete:false,offset};
}
export function verifyDriveMaster(file:DriveFile,input:{fileId:string;projectId:string;channelId:string;sourceId:string;size:number;contentType:string;requestId?:string}){
  return file.id===input.fileId&&!file.trashed&&Number(file.size)===input.size&&input.size>0&&file.mimeType===input.contentType&&/^[a-f0-9]{32}$/i.test(file.md5Checksum??"")&&file.appProperties?.creatorcrewProject===input.projectId&&file.appProperties.creatorcrewChannel===input.channelId&&file.appProperties.creatorcrewSource===input.sourceId&&(!input.requestId||file.appProperties.creatorcrewUpload===input.requestId);
}
