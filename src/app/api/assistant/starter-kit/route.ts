import {currentUser} from "@/lib/current-user";
import {assistantPilotAllowed,privateJson} from "@/assistant/http";
import {buildStarterKit} from "@/assistant/starter-kit";

export const runtime="nodejs";
export async function GET(){
  const user=await currentUser();
  if(!user)return privateJson({ok:false,error:"Sign in to your own CreatorCrew workspace to download the starter."},401);
  if(!assistantPilotAllowed(user.email))return privateJson({ok:false,error:"This local-assistant pilot is not enabled for your account."},403);
  try{
    const archive=await buildStarterKit();
    return new Response(new Uint8Array(archive),{headers:{"Content-Type":"application/zip","Content-Disposition":"attachment; filename=CreatorCrew-Pro-Starter.zip","Cache-Control":"private, no-store","Pragma":"no-cache","X-Content-Type-Options":"nosniff"}});
  }catch{return privateJson({ok:false,error:"The starter download is temporarily unavailable. Your channel connection has not changed. Please try again later."},503);}
}
