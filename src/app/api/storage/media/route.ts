import {NextResponse} from "next/server";
import {driveMasterForPath,readDriveMaster,validDriveMediaTicket} from "@/integrations/drive-media";
import {driveFailureMessage} from "@/integrations/drive-api";
export async function GET(request:Request){
  const query=new URL(request.url).searchParams,path=query.get("path")??"";
  if(!validDriveMediaTicket(path,query.get("expires"),query.get("signature")))return new Response(null,{status:403,headers:{"Cache-Control":"private, no-store"}});
  try{const master=await driveMasterForPath(path);if(!master)return new Response(null,{status:404});return await readDriveMaster(master,request.headers.get("range"));}
  catch(error){return NextResponse.json({error:driveFailureMessage(error)},{status:409,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});}
}
export const runtime="nodejs";
export const maxDuration=300;
