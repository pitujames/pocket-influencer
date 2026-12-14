import { createHash,randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db,databaseConfigured } from "@/db/client";
import { channels,jobs } from "@/db/schema";
import { authorizationUrl, appBaseUrl, providerConfig, providerReady, type OAuthPlatform } from "@/integrations/oauth";
import { currentUser } from "@/lib/current-user";

const supported=new Set<OAuthPlatform>(["instagram","facebook","threads","pinterest","snapchat","x"]);
function stateHash(value:string){return createHash("sha256").update(value).digest("hex")}

export async function GET(_:Request,{params}:{params:Promise<{platform:string}>}){
  const{platform:raw}=await params;if(!supported.has(raw as OAuthPlatform))return NextResponse.json({error:"Unsupported platform"},{status:404});const platform=raw as OAuthPlatform;
  const baseUrl=appBaseUrl();
  if(!databaseConfigured)return NextResponse.redirect(new URL("/settings/platforms?error=database",baseUrl));
  const user=await currentUser();if(!user)return NextResponse.redirect(new URL("/login?next=/settings/platforms",baseUrl));
  const[channel]=await db.select({id:channels.id}).from(channels).where(eq(channels.userId,user.id)).limit(1);if(!channel)return NextResponse.redirect(new URL("/foundation?setup=required",baseUrl));
  if(!providerReady(platform)){const url=new URL("/settings/platforms",baseUrl);url.searchParams.set("setup",platform);return NextResponse.redirect(url)}
  const state=randomBytes(32).toString("base64url");
  const codeVerifier=platform==="x"?randomBytes(48).toString("base64url"):undefined;
  const codeChallenge=codeVerifier?createHash("sha256").update(codeVerifier).digest("base64url"):undefined;
  await db.insert(jobs).values({type:"oauth_state",status:"pending",idempotencyKey:`oauth:${stateHash(state)}`,input:{userId:user.id,channelId:channel.id,platform,...(codeVerifier?{codeVerifier}: {})},attempts:0});
  return NextResponse.redirect(authorizationUrl(platform,state,codeChallenge),303);
}

export const runtime="nodejs";
