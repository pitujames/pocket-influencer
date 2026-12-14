import { createHash } from "node:crypto";
import { and,eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db,databaseConfigured } from "@/db/client";
import { jobs,platformConnections } from "@/db/schema";
import { appBaseUrl,exchangeCode,providerConfig,resolveIdentity,type OAuthPlatform } from "@/integrations/oauth";
import { oauthFailureReason } from "@/integrations/oauth-errors";
import { encryptSecret } from "@/lib/crypto";
import { currentUser } from "@/lib/current-user";

const supported=new Set<OAuthPlatform>(["instagram","facebook","threads","pinterest","snapchat","x"]);
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
function finish(key:string,value:string){const url=new URL("/accounts",appBaseUrl());url.searchParams.set(key,value);return NextResponse.redirect(url,303)}

export async function GET(request:Request,{params}:{params:Promise<{platform:string}>}){
  const{platform:raw}=await params;if(!supported.has(raw as OAuthPlatform))return finish("error","unsupported");const platform=raw as OAuthPlatform;
  if(!databaseConfigured)return finish("error","database");const user=await currentUser();if(!user)return finish("error","session");
  const url=new URL(request.url),code=url.searchParams.get("code"),state=url.searchParams.get("state"),providerError=url.searchParams.get("error");if(providerError)return finish("error",`${platform}-denied`);if(!code||!state)return finish("error",`${platform}-invalid-response`);
  const[job]=await db.select().from(jobs).where(and(eq(jobs.idempotencyKey,`oauth:${hash(state)}`),eq(jobs.type,"oauth_state"),eq(jobs.status,"pending"))).limit(1);
  const input=job?.input;if(!job||Date.now()-job.createdAt.getTime()>10*60_000||input.userId!==user.id||input.platform!==platform||typeof input.channelId!=="string")return finish("error",`${platform}-expired`);
  try{
    const token=await exchangeCode(platform,code,typeof input.codeVerifier==="string"?input.codeVerifier:undefined),identity=await resolveIdentity(platform,token);if(identity.accessToken)token.accessToken=identity.accessToken;token.metadata={...token.metadata,...identity.metadata,accountName:identity.name};const config=providerConfig(platform);
    await db.transaction(async tx=>{
      await tx.insert(platformConnections).values({channelId:input.channelId as string,platform,externalAccountId:identity.id,encryptedTokens:encryptSecret(JSON.stringify(token)),scopes:config.scopes,status:platform==="snapchat"?"needs_attention":"connected",verifiedAt:new Date()}).onConflictDoUpdate({target:[platformConnections.channelId,platformConnections.platform],set:{externalAccountId:identity.id,encryptedTokens:encryptSecret(JSON.stringify(token)),scopes:config.scopes,status:platform==="snapchat"?"needs_attention":"connected",verifiedAt:new Date()}});
      await tx.update(jobs).set({status:"completed",output:{platform,externalAccountId:identity.id},updatedAt:new Date()}).where(eq(jobs.id,job.id));
    });return finish("connected",platform);
  }catch(error){
    const message=error instanceof Error?error.message:"OAuth failed";
    console.error("OAuth callback failed",{platform,reason:oauthFailureReason(error),message});
    await db.update(jobs).set({status:"failed",error:message,updatedAt:new Date()}).where(eq(jobs.id,job.id));
    return finish("error",`${platform}-${oauthFailureReason(error)}`);
  }
}

export const runtime="nodejs";
