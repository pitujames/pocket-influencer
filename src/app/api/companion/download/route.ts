import {currentUser} from "@/lib/current-user";
import {privateJson} from "@/assistant/http";
import {buildCompanionPackage,COMPANION_PACKAGE_VERSION} from "@/companion/package";
export const runtime="nodejs";
export async function GET(){
 const user=await currentUser();if(!user)return privateJson({ok:false,error:"Sign in to download the CreatorCrew Companion installation package."},401);
 try{const archive=await buildCompanionPackage();return new Response(new Uint8Array(archive),{headers:{"Content-Type":"application/zip","Content-Disposition":`attachment; filename=CreatorCrew-Companion-${COMPANION_PACKAGE_VERSION}.zip`,"Cache-Control":"private, no-store","Pragma":"no-cache","X-Content-Type-Options":"nosniff","X-CreatorCrew-Companion-Version":COMPANION_PACKAGE_VERSION}});}
 catch{return privateJson({ok:false,error:"Companion package is temporarily unavailable. No account or permission was changed."},503);}
}
