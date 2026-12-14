import {NextResponse} from "next/server";
import {z} from "zod";
import {currentUser} from "@/lib/current-user";
import {sameOriginStorageRequest} from "@/domain/media-storage";
import {driveStorageEnabled} from "@/data/drive-storage";
import {archiveWebsiteMaster} from "@/data/drive-archive";
import {driveFailureMessage,storageBaseUrl} from "@/integrations/drive-api";
const schema=z.object({projectId:z.string().uuid(),artifactId:z.string().uuid(),retireAfterPublish:z.boolean(),confirm:z.literal(true)}).strict();
export async function POST(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(!sameOriginStorageRequest(request,storageBaseUrl()))return NextResponse.json({error:"Open storage settings in CreatorCrew."},{status:403,headers});
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401,headers});
  if(!driveStorageEnabled())return NextResponse.json({error:"Drive media storage is not enabled."},{status:503,headers});
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Review and confirm this exact file first."},{status:400,headers});
  try{return NextResponse.json(await archiveWebsiteMaster(user.id,parsed.data),{headers});}catch(error){return NextResponse.json({error:driveFailureMessage(error)},{status:409,headers});}
}
export const runtime="nodejs";
export const maxDuration=300;
