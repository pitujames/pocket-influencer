import {createHash,randomBytes} from "node:crypto";
import {NextResponse} from "next/server";
import {z} from "zod";
import {db} from "@/db/client";
import {jobs} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {encryptSecret} from "@/lib/crypto";
import {driveStorageEnabled,ownedStorageChannel} from "@/data/drive-storage";
import {driveOAuthUrl,storageBaseUrl} from "@/integrations/drive-api";
import {sameOriginStorageRequest} from "@/domain/media-storage";
const schema=z.object({channelId:z.string().uuid(),consent:z.literal(true)}).strict();
export async function POST(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(!sameOriginStorageRequest(request,storageBaseUrl()))return NextResponse.json({error:"Open storage setup from CreatorCrew."},{status:403,headers});
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401,headers});
  if(!driveStorageEnabled())return NextResponse.json({error:"Drive media storage is not enabled."},{status:503,headers});
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Choose your channel and confirm the storage permission first."},{status:400,headers});
  const channel=await ownedStorageChannel(user.id,parsed.data.channelId);if(!channel)return NextResponse.json({error:"Channel not found."},{status:404,headers});
  if(!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return NextResponse.json({error:"Google app-owner setup is required."},{status:503,headers});
  const state=randomBytes(32).toString("base64url"),verifier=randomBytes(48).toString("base64url"),hash=createHash("sha256").update(state).digest("hex");
  await db.insert(jobs).values({type:"drive_oauth_state",status:"pending",idempotencyKey:`drive-oauth:${hash}`,input:{userId:user.id,channelId:channel.id,sealedVerifier:encryptSecret(verifier)}});
  const response=NextResponse.json({url:driveOAuthUrl(state,createHash("sha256").update(verifier).digest("base64url"))},{headers});
  response.cookies.set("cc-drive-oauth",hash,{httpOnly:true,secure:new URL(storageBaseUrl()).protocol==="https:",sameSite:"lax",path:"/api/storage/drive/callback",maxAge:600});return response;
}
export const runtime="nodejs";
