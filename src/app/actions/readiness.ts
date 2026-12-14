"use server";
import {randomUUID} from "node:crypto";
import {and,eq,lt} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {connectedPlatformToken} from "@/integrations/publish-context";
import type {ReleasePreflight} from "@/domain/release-preflight";

/** Two bounded GETs using existing consent. Never subscribes, creates media or sends. */
export async function checkInstagramReleaseSetupAction(){
  const user=await currentUser();if(!user||!databaseConfigured)return {ok:false as const,error:"Sign in to check your account."};
  const [channel]=await db.select({id:channels.id}).from(channels).where(eq(channels.userId,user.id)).limit(1);
  if(!channel)return {ok:false as const,error:"Save Channel DNA first."};
  const input={userId:user.id,token:randomUUID()};
  const [claim]=await db.insert(jobs).values({type:"release_preflight",status:"checking",idempotencyKey:`release-preflight:${user.id}`,input}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"checking",input,error:null,updatedAt:new Date()},setWhere:lt(jobs.updatedAt,new Date(Date.now()-60_000))}).returning({id:jobs.id});
  if(!claim)return {ok:false as const,error:"Please wait one minute before checking again."};
  try{
    const connection=await connectedPlatformToken(channel.id,"instagram");
    if(!connection)throw new Error("Connection unavailable");
    const options={headers:{Authorization:`Bearer ${connection.accessToken}`},cache:"no-store" as const,signal:AbortSignal.timeout(12_000)};
    const response=await fetch("https://graph.instagram.com/me?fields=id,account_type",options);
    if(!response.ok)throw new Error("Identity unavailable");
    const identity=await response.json() as {id?:unknown;account_type?:unknown};
    const identityMatches=identity.id===connection.externalAccountId;
    if(!identityMatches)throw new Error("Identity changed");
    let messagesSubscription:ReleasePreflight["messagesSubscription"]="unavailable";
    if(connection.scopes.includes("instagram_business_manage_messages")){
      try{
        const subscribed=await fetch("https://graph.instagram.com/me/subscribed_apps?fields=id,subscribed_fields",{...options,signal:AbortSignal.timeout(12_000)});
        if(subscribed.ok){
          const body=await subscribed.json() as {data?:Array<{id?:string;subscribed_fields?:string[]}>};
          // Do not mistake an unrelated app's subscription for this app's.
          const appIds=[process.env.INSTAGRAM_APP_ID,process.env.FACEBOOK_APP_ID].filter(Boolean);
          messagesSubscription=body.data?.some(app=>appIds.includes(app.id)&&Array.isArray(app.subscribed_fields)&&app.subscribed_fields.includes("messages"))?"confirmed":"not_found";
        }
      }catch{/* Identity and publishing checks remain useful when subscriptions cannot be read. */}
    }
    const result:ReleasePreflight={checkedAt:new Date().toISOString(),identityMatches,businessAccount:identity.account_type==="BUSINESS",publishingPermission:connection.scopes.includes("instagram_business_content_publish"),messagingPermission:connection.scopes.includes("instagram_business_manage_messages"),messagesSubscription};
    await db.update(jobs).set({status:"completed",output:result,updatedAt:new Date()}).where(and(eq(jobs.id,claim.id),eq(jobs.input,input)));
    return {ok:true as const,result};
  }catch{
    const error="Instagram setup could not be verified. Check the existing account connection; no Story, subscription or message was created.";
    await db.update(jobs).set({status:"failed",output:null,error,updatedAt:new Date()}).where(and(eq(jobs.id,claim.id),eq(jobs.input,input)));
    return {ok:false as const,error};
  }
}
