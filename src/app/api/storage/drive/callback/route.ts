import {createHash} from "node:crypto";
import {and,eq} from "drizzle-orm";
import {NextResponse,type NextRequest} from "next/server";
import {db} from "@/db/client";
import {jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {decryptSecret} from "@/lib/crypto";
import {driveStorageEnabled,ownedStorageChannel,saveDriveConnection} from "@/data/drive-storage";
import {driveAbout,driveFailureMessage,exchangeDriveCode,storageBaseUrl} from "@/integrations/drive-api";
function finish(error?:string){const url=new URL("/settings/storage",storageBaseUrl());url.searchParams.set(error?"error":"connected",error??"drive");const response=NextResponse.redirect(url,303);response.headers.set("Cache-Control","private, no-store");response.headers.set("X-Content-Type-Options","nosniff");response.cookies.set("cc-drive-oauth","",{path:"/api/storage/drive/callback",maxAge:0});return response;}
export async function GET(request:NextRequest){
  const user=await currentUser();if(!user||!driveStorageEnabled())return finish("Storage connection is unavailable. Sign in to your own workspace.");
  const state=request.nextUrl.searchParams.get("state"),code=request.nextUrl.searchParams.get("code");if(!state||!/^[A-Za-z0-9_-]{43}$/.test(state)||!code||code.length>4096||request.nextUrl.searchParams.has("error"))return finish("Google authorization was not completed. Existing connections are unchanged.");
  const hash=createHash("sha256").update(state).digest("hex");if(request.cookies.get("cc-drive-oauth")?.value!==hash)return finish("Storage authorization session did not match this browser. Start again from Video storage.");
  const [job]=await db.select().from(jobs).where(and(eq(jobs.type,"drive_oauth_state"),eq(jobs.idempotencyKey,`drive-oauth:${hash}`),eq(jobs.status,"pending"))).limit(1);
  if(!job||Date.now()-job.createdAt.getTime()>600000||job.input.userId!==user.id||typeof job.input.channelId!=="string"||typeof job.input.sealedVerifier!=="string"||!await ownedStorageChannel(user.id,job.input.channelId))return finish("Storage authorization expired. Start again from Video storage.");
  const [claimed]=await db.update(jobs).set({status:"processing",updatedAt:new Date()}).where(and(eq(jobs.id,job.id),eq(jobs.status,"pending"))).returning({id:jobs.id});if(!claimed)return finish("This authorization was already used. Refresh Video storage.");
  try{
    const token=await exchangeDriveCode(code,decryptSecret(job.input.sealedVerifier));const about=await driveAbout(token.accessToken);await saveDriveConnection(job.input.channelId,token,about);
    await db.update(jobs).set({status:"completed",input:{userId:user.id,channelId:job.input.channelId},output:{email:about.user.emailAddress},updatedAt:new Date()}).where(eq(jobs.id,job.id));return finish();
  }catch(error){const message=driveFailureMessage(error);await db.update(jobs).set({status:"failed",input:{userId:user.id,channelId:job.input.channelId},error:message,updatedAt:new Date()}).where(eq(jobs.id,job.id));return finish(message);}
}
export const runtime="nodejs";
