import {currentUser} from "@/lib/current-user";
import {boundedJson,privateJson,sameOrigin} from "@/assistant/http";
import {returnToApiMode} from "@/assistant/state";
import {revalidatePath} from "next/cache";
export async function POST(request:Request){
  if(!sameOrigin(request))return privateJson({ok:false},403);
  const user=await currentUser();if(!user)return privateJson({ok:false},401);
  const input=await boundedJson(request,1000).catch(()=>null);
  if(!input||typeof input!=="object"||!("mode" in input)||input.mode!=="api")return privateJson({ok:false},400);
  await returnToApiMode(user.id);revalidatePath("/", "layout");
  return privateJson({ok:true,message:"API mode restored. Assistant connections revoked; no saved key was activated and no generation was run."});
}
