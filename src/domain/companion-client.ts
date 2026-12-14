import {REQUEST_EVENT,RESPONSE_EVENT} from "../../browser-extension/protocol.mjs";
export type CompanionResponse={ok:boolean;error?:string;value?:{oneClickLaunch?:boolean;launchToken?:string;copied?:boolean;copiedPreviously?:boolean;alreadyOpened?:boolean;version?:string;assistants?:string[];websiteBridge?:boolean;opened?:boolean;connected?:boolean;draftId?:string;nonce?:string}};
/** Local extension handshake only. No HTTP, credentials or model invocation. */
export function askCompanion(command:"presence"|"open"|"connect"|"launch"|"complete",packet?:unknown,launchToken?:string):Promise<CompanionResponse>{
 return new Promise(resolve=>{
  const requestId=crypto.randomUUID();
  const finish=(result:CompanionResponse)=>{clearTimeout(timer);window.removeEventListener(RESPONSE_EVENT,receive);resolve(result);};
  const receive=(event:Event)=>{if(!(event instanceof CustomEvent)||typeof event.detail!=="string"||event.detail.length>2000)return;try{const response=JSON.parse(event.detail);if(response.requestId===requestId&&response.command===command&&typeof response.ok==="boolean")finish(response);}catch{}};
  const timer=setTimeout(()=>finish({ok:false,error:"Companion not detected. Update/install it in this Chrome profile, refresh this page, then check again."}),command==="presence"?1500:7000);
  window.addEventListener(RESPONSE_EVENT,receive);
  window.dispatchEvent(new CustomEvent(REQUEST_EVENT,{detail:JSON.stringify({requestId,command,...(packet?{packet}:{}),...(launchToken?{launchToken}:{})})}));
 });
}

/** Called only after the app confirms a private save; releases matching local recovery text. */
export function savedCompanionBinding(){return (document.getElementById("creatorcrew-companion-bridge") as HTMLTextAreaElement|null)?.value??"";}
export async function finishSavedCompanion(draft:import("./ai-workbench").WorkbenchDraft,binding:string){
 if(!binding)return;
 try{const old=JSON.parse(binding);if(old.draftId!==draft.id||old.channelId!==draft.input.channelId)return;
 const{buildCompanionPacket}=await import("./companion");const packet=await buildCompanionPacket(draft,old.nonce,old.destination,window.location.origin);
 await askCompanion("complete",packet);
 }catch{/* A save remains valid if the local extension is absent. Recovery text is kept. */}
}
