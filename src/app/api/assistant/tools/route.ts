import {z} from "zod";
import {revalidatePath} from "next/cache";
import {assistantIdentity,allowAssistantRequest} from "@/assistant/state";
import {callAssistantTool} from "@/assistant/tools";
import {toolList} from "@/assistant/contracts";
import {assistantEnabled,boundedJson,privateJson,sameOrigin} from "@/assistant/http";
export const runtime="nodejs";
export const maxDuration=30;
export async function POST(request:Request){
  if(!assistantEnabled())return privateJson({ok:false,error:"Assistant connections are disabled."},503);
  if(request.headers.has("origin")&&!sameOrigin(request))return privateJson({ok:false,error:"Origin not allowed."},403);
  const authorization=request.headers.get("authorization")??"";
  const identity=await assistantIdentity(authorization.startsWith("Bearer ")?authorization.slice(7):"").catch(()=>null);
  if(!identity)return privateJson({ok:false,error:"Connection expired, revoked or invalid. Reconnect from your own CreatorCrew settings."},401);
  if(!await allowAssistantRequest(identity))return privateJson({ok:false,error:"Connection request limit reached. Wait one minute; no paid fallback was started."},429);
  const parsed=z.discriminatedUnion("operation",[
    z.object({operation:z.literal("list")}).strict(),
    z.object({operation:z.literal("call"),name:z.string().min(1).max(80),arguments:z.unknown()}).strict(),
  ]).safeParse(await boundedJson(request).catch(()=>null));
  if(!parsed.success)return privateJson({ok:false,error:"Invalid tool request."},400);
  if(parsed.data.operation==="list")return privateJson({ok:true,tools:toolList()});
  try{
    const result=await callAssistantTool(identity,parsed.data.name,parsed.data.arguments);
    if(parsed.data.name.startsWith("creatorcrew_save_"))revalidatePath("/", "layout");
    return privateJson({ok:true,result});
  }catch(error){
    const message=error instanceof Error?error.message:"";
    const safe=/^(Check tool input:|Unknown tool\.|This channel|Project not found|This requestId|Channel DNA changed|Comment not found|A reply has already)/.test(message);
    return privateJson({ok:false,error:safe?message.slice(0,1600):"The tool could not complete. Refresh context before retrying. No model fallback or public delivery was attempted."},409);
  }
}
