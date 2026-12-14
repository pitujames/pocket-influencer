import {workbenchComparisonPrompt,type WorkbenchDraft} from "./ai-workbench";
import {packetError,textDigest,type CompanionPacket} from "../../browser-extension/protocol.mjs";
export {BRIDGE_ID,IMPORT_EVENT,RECEIPT_EVENT,transferError,packetError} from "../../browser-extension/protocol.mjs";
export type {CompanionPacket,CompanionTransfer} from "../../browser-extension/protocol.mjs";
export async function buildCompanionPacket(draft:WorkbenchDraft,nonce:string,destination:"pro"|"review",origin:string,preview=false):Promise<CompanionPacket>{
 if(destination==="review"&&(!draft.results.pro||!draft.results.api))throw new Error("Save both answers before preparing a comparison task.");
 const[pro,api,review]=await Promise.all([textDigest(draft.results.pro),textDigest(draft.results.api),textDigest(draft.results.review??"")]);
 const packet:CompanionPacket={protocol:1,app:"creatorcrew-companion",draftId:draft.id,channelId:draft.input.channelId,channelName:draft.context.channel.name,title:draft.input.idea.slice(0,180),task:draft.input.task,
  ...(draft.input.projectId?{projectId:draft.input.projectId}:{}),version:draft.version,nonce,destination,assistant:draft.input.assistant??"gemini",prompt:destination==="pro"?draft.prompt:workbenchComparisonPrompt(draft.input,draft.context,draft.results),returnUrl:`${origin}/settings/assistant?draft=${draft.id}`,savedHashes:{pro,api,review},
  ...(preview?{preview:true}:{}),...(draft.handoff?{handoff:{projectId:draft.handoff.projectId,artifactId:draft.handoff.artifactId,source:draft.handoff.source}}:{})};
 const error=packetError(packet,{allowPreview:preview});if(error)throw new Error(error);return packet;
}
