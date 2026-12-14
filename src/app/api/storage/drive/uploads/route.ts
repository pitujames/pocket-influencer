import {NextResponse} from "next/server";
import {z} from "zod";
import {currentUser} from "@/lib/current-user";
import {storageUploadSchema,sameOriginStorageRequest} from "@/domain/media-storage";
import {prepareDriveUpload,completeDriveUpload} from "@/data/drive-uploads";
import {driveStorageEnabled} from "@/data/drive-storage";
import {driveFailureMessage,storageBaseUrl} from "@/integrations/drive-api";
const requestSchema=z.discriminatedUnion("action",[z.object({action:z.literal("start"),upload:storageUploadSchema}).strict(),z.object({action:z.literal("complete"),jobId:z.string().uuid()}).strict()]);
export async function POST(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(!sameOriginStorageRequest(request,storageBaseUrl()))return NextResponse.json({error:"Start uploads from CreatorCrew."},{status:403,headers});
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401,headers});
  if(!driveStorageEnabled())return NextResponse.json({error:"Drive media storage is not enabled."},{status:503,headers});
  const parsed=requestSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Check the file and project details."},{status:400,headers});
  try{return NextResponse.json(parsed.data.action==="start"?await prepareDriveUpload(user.id,parsed.data.upload):await completeDriveUpload(user.id,parsed.data.jobId),{headers});}
  catch(error){return NextResponse.json({error:driveFailureMessage(error)},{status:409,headers});}
}
export const runtime="nodejs";
export const maxDuration=60;
