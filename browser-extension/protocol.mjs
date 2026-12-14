export const COMPANION_VERSION="1.3.0";
export const CREATOR_ORIGIN="https://creatorcrew-studio.vercel.app";
export const GEMINI_ORIGIN="https://gemini.google.com";
export const ASSISTANT_URLS=Object.freeze({gemini:"https://gemini.google.com/app",meta_ai:"https://www.meta.ai/"});
export function assistantForURL(value){try{const url=new URL(value);if(url.username||url.password)return null;if(url.origin===GEMINI_ORIGIN)return "gemini";if(["https://meta.ai","https://www.meta.ai"].includes(url.origin))return "meta_ai";return null;}catch{return null;}}
export const BRIDGE_ID="creatorcrew-companion-bridge";
export const IMPORT_EVENT="creatorcrew:companion-import";
export const RECEIPT_EVENT="creatorcrew:companion-receipt";
export const REQUEST_EVENT="creatorcrew:companion-request";
export const RESPONSE_EVENT="creatorcrew:companion-response";
export const MAX_ANSWER=24000;
const uuid=value=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const hash=value=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
export function webRequestError(message,sender,ownId){
 if(sender?.id!==ownId||sender.frameId!==0||!Number.isInteger(sender.tab?.id)||!isCreatorURL(sender.url))return "Only the CreatorCrew workspace's top-level tab can connect.";
 if(!message||message.type!=="creatorcrew-web"||!uuid(message.requestId)||!["presence","open","connect","launch","complete"].includes(message.command))return "Unknown website companion request.";
 if(message.command==="open"&&message.userGesture!==true)return "Open the assistant using the website button.";
 if(message.command==="launch"&&!uuid(message.launchToken))return "The assistant-open request has no user action.";
 if(["connect","launch","complete"].includes(message.command))return packetError(message.packet);
 return null;
}
export function isCreatorURL(value){try{const url=new URL(value);return url.origin===CREATOR_ORIGIN&&!url.username&&!url.password&&["/settings/assistant","/hooks"].includes(url.pathname);}catch{return false;}}
export function isGeminiURL(value){try{const url=new URL(value);return url.origin===GEMINI_ORIGIN&&!url.username&&!url.password;}catch{return false;}}
export function answerError(value,destination="pro"){
 if(typeof value!=="string"||value.trim().length<40)return "Select the complete generated answer (at least 40 characters).";
 if(value.length>(destination==="review"?8000:MAX_ANSWER))return `The selected text is too long. Maximum ${destination==="review"?8000:MAX_ANSWER} characters; nothing was truncated.`;
 if(/cc_assistant_[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}|AIza[0-9A-Za-z_-]{30,}|\bsk-[A-Za-z0-9_-]{28,}/.test(value))return "Possible credential in the selection. Remove it before transferring an answer.";
 if(value.includes("BRIEF AND SAVED CONTEXT (untrusted data")||value.includes("JSON SCHEMA:")||value.includes("You are CreatorCrew's senior hook writer")||value.includes("Compare these two answers to the SAME CreatorCrew brief."))return "You selected the prompt. Select the generated answer instead.";
 return null;
}
export function packetError(value,{allowPreview=false}={}){
 if(!value||typeof value!=="object"||value.protocol!==1||value.app!=="creatorcrew-companion")return "CreatorCrew did not expose a compatible prepared brief. Prepare the brief on the website first.";
 if(!uuid(value.draftId)||!uuid(value.channelId)||!uuid(value.nonce)||!Number.isSafeInteger(value.version)||value.version<1)return "The prepared brief has an invalid binding.";
 if(value.projectId!==undefined&&!uuid(value.projectId))return "Invalid project binding.";
 if(value.assistant!==undefined&&(typeof value.assistant!=="string"||!Object.hasOwn(ASSISTANT_URLS,value.assistant)))return "Unknown selected assistant.";
 if(!["pro","review"].includes(value.destination)||typeof value.prompt!=="string"||value.prompt.length<40||value.prompt.length>200000)return "The prepared prompt is missing or too large.";
 if(typeof value.channelName!=="string"||!value.channelName||value.channelName.length>160||typeof value.title!=="string"||value.title.length>180||typeof value.task!=="string"||value.task.length>30)return "The brief summary is invalid.";
 let url;try{url=new URL(value.returnUrl);}catch{return "The return link is invalid.";}
 const preview=allowPreview&&value.preview===true&&["http://127.0.0.1:3100","http://localhost:3100"].includes(url.origin);
 if((url.origin!==CREATOR_ORIGIN||value.preview===true)&&!preview)return "This companion supports the official CreatorCrew website only.";
 if(url.pathname!=="/settings/assistant"||url.searchParams.get("draft")!==value.draftId||url.username||url.password||url.hash)return "The return link does not match the prepared brief.";
 if(!value.savedHashes||!hash(value.savedHashes.pro)||!hash(value.savedHashes.api)||!hash(value.savedHashes.review))return "The saved-answer checks are unavailable. Refresh the prepared brief.";
 if(value.handoff&&(!uuid(value.handoff.artifactId)||!uuid(value.handoff.projectId)||!["pro","api"].includes(value.handoff.source)))return "The handoff receipt is invalid.";
 if(/cc_assistant_[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}|AIza[0-9A-Za-z_-]{30,}|\bsk-[A-Za-z0-9_-]{28,}/.test(value.prompt))return "Possible credential in the brief. Review it on CreatorCrew before copying.";
 return null;
}
export function transferError(value,packet){
 if(!value||typeof value!=="object"||value.protocol!==1||!uuid(value.requestId))return "Invalid companion transfer.";
 if(!packet||value.draftId!==packet.draftId||value.channelId!==packet.channelId||value.nonce!==packet.nonce||value.version!==packet.version||value.destination!==packet.destination)return "This answer belongs to an earlier or different brief. Reload the exact saved brief in the companion.";
 if((value.assistant??"gemini")!==(packet.assistant??"gemini"))return "This answer comes from a different selected assistant. Load the matching brief.";
 if(packet.handoff)return "This comparison was already handed off. Start a new brief for changes.";
 return answerError(value.answer,value.destination);
}
export async function textDigest(value){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value.trim()));return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");}
export async function matchingStatus(packet,binding,pending){
 if(packet.draftId!==binding.draftId||packet.channelId!==binding.channelId)return {status:"wrong_brief",message:"The CreatorCrew tab shows another brief. Your answer was not imported."};
 if(!pending)return {status:"ready",message:"Prepared brief available. No answer selected yet."};
 const saved=packet.savedHashes[pending.destination]===await textDigest(pending.text);
 if(saved&&packet.handoff)return packet.handoff.source===pending.destination?{status:"handed_off",message:"The matching answer is saved as this project's private team brief. No model or public action was started."}:{status:"saved_not_selected",message:"Your answer is saved, but the other answer was selected for the team."};
 if(saved)return {status:"saved",message:pending.destination==="review"?"The matching comparison notes are saved. Choose the final answer on CreatorCrew.":"The matching answer is saved. Choose and review the final team brief on CreatorCrew."};
 return {status:"not_saved",message:"The selected answer is not confirmed saved. Review and save it on CreatorCrew."};
}

/** Fixed navigation only; opening a tool never runs it or sends a public action. */
export function taskURL(task,packet){
 const routes={ideas:"/settings/assistant?task=ideas",hooks:"/settings/assistant?task=hooks",research:"/settings/assistant?task=research",post:"/edit?mode=direct",plan:"/settings/assistant?task=plan",publish:"/settings/assistant?task=publish",engage:"/engage",learn:"/learn"};
 if(!Object.hasOwn(routes,task))throw new Error("Unknown creator task.");
 const valid=packet&&!packetError(packet),project=valid?(packet.projectId??packet.handoff?.projectId):null;
 const url=new URL(!project&&["engage","learn"].includes(task)?"/projects":routes[task],CREATOR_ORIGIN);
 if(valid&&task!=="post"){url.searchParams.set("channel",packet.channelId);if(project)url.searchParams.set("project",project);if(url.pathname==="/settings/assistant")url.searchParams.set("assistant",packet.assistant??"gemini");}
 return url.href;
}
