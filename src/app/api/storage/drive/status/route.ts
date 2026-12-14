import {NextResponse} from "next/server";
import {and,eq} from "drizzle-orm";
import {z} from "zod";
import {db} from "@/db/client";
import {channels,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {refreshStorageAccount,storageConnectionView} from "@/data/drive-storage";
import {driveFailureMessage,storageBaseUrl} from "@/integrations/drive-api";
import {sameOriginStorageRequest} from "@/domain/media-storage";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401,headers});
  const query=new URL(request.url).searchParams,project=query.get("project"),channel=query.get("channel");
  if(project){
    if(!z.string().uuid().safeParse(project).success)return NextResponse.json({error:"Invalid project."},{status:400,headers});
    const [owned]=await db.select({channelId:channels.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,project)).limit(1);
    if(!owned)return NextResponse.json({error:"Project not found."},{status:404,headers});return NextResponse.json(await storageConnectionView(user.id,owned.channelId),{headers});
  }
  if(channel&&!z.string().uuid().safeParse(channel).success)return NextResponse.json({error:"Invalid channel."},{status:400,headers});return NextResponse.json(await storageConnectionView(user.id,channel??undefined),{headers});
}
export async function POST(request:Request){
  if(!sameOriginStorageRequest(request,storageBaseUrl()))return NextResponse.json({error:"Open storage settings from CreatorCrew."},{status:403,headers});
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401,headers});
  const parsed=z.object({channelId:z.string().uuid()}).strict().safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Choose a channel."},{status:400,headers});
  try{return NextResponse.json(await refreshStorageAccount(user.id,parsed.data.channelId),{headers});}catch(error){return NextResponse.json({error:driveFailureMessage(error)},{status:409,headers});}
}
