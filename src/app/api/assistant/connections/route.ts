import {z} from "zod";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {connectionRequest} from "@/assistant/contracts";
import {createAssistantConnection,revokeAssistantConnection} from "@/assistant/state";
import {assistantPilotAllowed,boundedJson,privateJson,sameOrigin} from "@/assistant/http";
export const runtime="nodejs";
export async function POST(request:Request){
  if(!sameOrigin(request))return privateJson({ok:false,error:"Use the connection page on this CreatorCrew site."},403);
  const user=await currentUser();if(!user)return privateJson({ok:false,error:"Sign in to your own CreatorCrew workspace."},401);
  if(!assistantPilotAllowed(user.email))return privateJson({ok:false,error:"This private pilot has not been enabled for your account. Pricing and public access are not announced."},403);
  let input:unknown;try{input=await boundedJson(request,4000);}catch{return privateJson({ok:false,error:"Check the connection request."},400);}
  const parsed=connectionRequest.safeParse(input);if(!parsed.success)return privateJson({ok:false,error:"Choose your channel and a connection name."},400);
  try{
    const result=await createAssistantConnection(user.id,parsed.data);
    revalidatePath("/", "layout");
    return privateJson({ok:true,config:{version:1,baseUrl:new URL(request.url).origin,token:result.token,expiresAt:result.expiresAt,channelId:parsed.data.channelId},scopes:result.scopes});
  }catch(error){const message=error instanceof Error?error.message:"";return privateJson({ok:false,error:/^(Choose a channel|Revoke an old|An API generation)/.test(message)?message:"Connection could not be created. Refresh the list before trying again."},409);}
}
export async function DELETE(request:Request){
  if(!sameOrigin(request))return privateJson({ok:false,error:"Use this site's connection page."},403);
  const user=await currentUser();if(!user)return privateJson({ok:false,error:"Sign in first."},401);
  const parsed=z.object({id:z.string().uuid()}).strict().safeParse(await boundedJson(request,2000).catch(()=>null));
  if(!parsed.success)return privateJson({ok:false,error:"Choose a connection."},400);
  const ok=await revokeAssistantConnection(user.id,parsed.data.id);revalidatePath("/settings/assistant");return privateJson({ok},ok?200:404);
}
