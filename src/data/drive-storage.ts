import "server-only";
import {and,desc,eq} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,platformConnections} from "@/db/schema";
import {decryptSecret,encryptSecret} from "@/lib/crypto";
import {DRIVE_FILE_SCOPE} from "@/domain/media-storage";
import {driveAbout,DriveFailure,refreshDriveToken,type DriveAbout,type DriveToken} from "@/integrations/drive-api";

export const DRIVE_PLATFORM="google_drive";
export function driveStorageEnabled(){return process.env.CREATOR_DRIVE_MEDIA_ENABLED==="true";}
export async function ownedStorageChannel(userId:string,channelId?:string){
  if(!databaseConfigured)return null;
  const [channel]=await db.select({id:channels.id,name:channels.name}).from(channels).where(channelId?and(eq(channels.userId,userId),eq(channels.id,channelId)):eq(channels.userId,userId)).orderBy(desc(channels.updatedAt)).limit(1);return channel??null;
}
type SavedDriveToken=DriveToken&{email:string;permissionId:string;quota:DriveAbout["storageQuota"]};
const refreshes=new Map<string,Promise<SavedDriveToken>>();
export async function channelDriveToken(channelId:string){
  if(!driveStorageEnabled())throw new DriveFailure("disabled","Drive media storage is not enabled for this deployment.");
  const [row]=await db.select().from(platformConnections).where(and(eq(platformConnections.channelId,channelId),eq(platformConnections.platform,DRIVE_PLATFORM))).limit(1);
  if(!row?.encryptedTokens||row.status!=="connected"||!row.externalAccountId||!row.scopes.includes(DRIVE_FILE_SCOPE))throw new DriveFailure("connection","Connect this channel’s storage account in Video storage first.");
  let token:SavedDriveToken;try{token=JSON.parse(decryptSecret(row.encryptedTokens));}catch{throw new DriveFailure("connection","Drive connection could not be read. Reconnect the same storage account.");}
  if(!token.accessToken||token.permissionId!==row.externalAccountId)throw new DriveFailure("identity","Drive storage identity needs review.");
  if(Date.parse(token.expiresAt)>Date.now()+60000)return token;
  if(!token.refreshToken)throw new DriveFailure("expired","Reconnect this same Drive account to renew storage access.");
  let pending=refreshes.get(row.id);
  if(!pending){pending=(async()=>{
    try{const refreshed={...token,...await refreshDriveToken(token.refreshToken!)};await db.update(platformConnections).set({encryptedTokens:encryptSecret(JSON.stringify(refreshed)),verifiedAt:new Date()}).where(eq(platformConnections.id,row.id));return refreshed;}
    catch(error){await db.update(platformConnections).set({status:"needs_attention"}).where(eq(platformConnections.id,row.id));throw error;}
    finally{refreshes.delete(row.id);}
  })();refreshes.set(row.id,pending);}
  return pending;
}
export async function saveDriveConnection(channelId:string,token:DriveToken,about:DriveAbout){
  return db.transaction(async tx=>{
  // Serialize separate consent callbacks so another account cannot replace the
  // first storage identity while both callbacks are finishing.
  const [channel]=await tx.select({id:channels.id}).from(channels).where(eq(channels.id,channelId)).for("update");
  if(!channel)throw new DriveFailure("owner","Storage channel no longer exists.");
  const [existing]=await tx.select().from(platformConnections).where(and(eq(platformConnections.channelId,channelId),eq(platformConnections.platform,DRIVE_PLATFORM))).limit(1);
  if(existing?.externalAccountId&&existing.externalAccountId!==about.user.permissionId)throw new DriveFailure("identity","This channel already has a different storage account. Its existing masters must remain accessible; reconnect the same account.");
  let old:SavedDriveToken|undefined;try{if(existing?.encryptedTokens)old=JSON.parse(decryptSecret(existing.encryptedTokens));}catch{}
  const saved:SavedDriveToken={...token,refreshToken:token.refreshToken??old?.refreshToken,email:about.user.emailAddress,permissionId:about.user.permissionId,quota:about.storageQuota};
  if(!saved.refreshToken)throw new DriveFailure("refresh","Google did not provide renewable storage access. Review this app’s Drive consent and reconnect; no other account token will be used.");
  const values={externalAccountId:about.user.permissionId,encryptedTokens:encryptSecret(JSON.stringify(saved)),scopes:[DRIVE_FILE_SCOPE],status:"connected" as const,verifiedAt:new Date()};
  await tx.insert(platformConnections).values({channelId,platform:DRIVE_PLATFORM,...values}).onConflictDoUpdate({target:[platformConnections.channelId,platformConnections.platform],set:values});
  });
}
export async function storageConnectionView(userId:string,channelId?:string){
  const channel=await ownedStorageChannel(userId,channelId);if(!channel)return null;
  const [row]=await db.select().from(platformConnections).where(and(eq(platformConnections.channelId,channel.id),eq(platformConnections.platform,DRIVE_PLATFORM))).limit(1);
  let saved:Partial<SavedDriveToken>={};try{if(row?.encryptedTokens)saved=JSON.parse(decryptSecret(row.encryptedTokens));}catch{}
  return{channel,enabled:driveStorageEnabled(),configured:Boolean(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET),connected:row?.status==="connected",needsAttention:row?.status==="needs_attention",email:typeof saved.email==="string"?saved.email:null,quota:saved.quota??null,checkedAt:row?.verifiedAt?.toISOString()??null};
}
export async function refreshStorageAccount(userId:string,channelId:string){
  const channel=await ownedStorageChannel(userId,channelId);if(!channel)throw new DriveFailure("owner","Storage channel not found.");
  const token=await channelDriveToken(channel.id),about=await driveAbout(token.accessToken);
  if(about.user.permissionId!==token.permissionId)throw new DriveFailure("identity","Drive returned a different storage identity; no account was changed.");
  await saveDriveConnection(channel.id,token,about);return storageConnectionView(userId,channel.id);
}
