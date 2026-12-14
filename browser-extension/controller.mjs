import {answerError,isCreatorURL,isGeminiURL,packetError,matchingStatus,CREATOR_ORIGIN,GEMINI_ORIGIN,ASSISTANT_URLS,assistantForURL,COMPANION_VERSION} from "./protocol.mjs";
import {readPreparedBrief,deliverForReview} from "./page-bridge.mjs";
const KEY="creatorcrewCompanion";
/** All tab access is explicit and restricted. No fetch, provider session, cookies or model call. */
export function createCompanionController(api){
 let serial=Promise.resolve();
 const read=async()=> (await api.storage.session.get(KEY))[KEY]??{binding:null,pending:null,notice:"Start with your idea in CreatorCrew."};
 const write=async state=>{await api.storage.session.set({[KEY]:state});return state;};
 const enqueue=work=>{const next=serial.then(work,work);serial=next.catch(()=>{});return next;};
 async function packetFrom(tab,transport){if(!tab||!Number.isInteger(tab.id)||!isCreatorURL(tab.url))throw new Error("Open your prepared CreatorCrew brief and click the companion icon on that tab first.");
  const packet=transport==="content"?await api.tabs.sendMessage(tab.id,{type:"creatorcrew-read"}):(await api.scripting.executeScript({target:{tabId:tab.id},func:readPreparedBrief}))?.[0]?.result;
  const error=packetError(packet);if(error)throw new Error(error);return packet;}
 function checkHeld(state,packet){if(state.pending&&state.binding&&(packet.draftId!==state.binding.packet.draftId||packet.channelId!==state.binding.packet.channelId||packet.destination!==state.binding.packet.destination||packet.prompt!==state.binding.packet.prompt||(packet.assistant??"gemini")!==(state.binding.packet.assistant??"gemini")))throw new Error("A selected answer belongs to your previous brief. Finish or explicitly discard it before loading a different task.");}
 return{
  read,
  connect:(packet,tab)=>enqueue(async()=>{const error=packetError(packet);if(error)throw new Error(error);if(!Number.isInteger(tab?.id)||!isCreatorURL(tab.url))throw new Error("This CreatorCrew tab cannot connect.");const state=await read();checkHeld(state,packet);
   const next=await write({...state,binding:{tabId:tab.id,packet,transport:"content"},notice:`Connected to ${packet.channelName}. Your brief is ready; no model has run.`});
   return{connected:true,version:COMPANION_VERSION,draftId:next.binding.packet.draftId,nonce:packet.nonce};}),
  load:()=>enqueue(async()=>{const state=await read();const[tab]=await api.tabs.query({active:true,currentWindow:true});const packet=await packetFrom(tab);
   checkHeld(state,packet);
   return await write({...state,binding:{tabId:tab.id,packet},notice:`${packet.channelName}: ${packet.destination==="review"?"comparison task":"brief"} loaded. Pro has not run.`});}),
  capture:(selection,sourceURL)=>enqueue(async()=>{const state=await read();if(!state.binding)throw new Error("Load a prepared CreatorCrew brief before selecting an answer.");if(state.binding.packet.handoff)throw new Error("This brief was already handed off. Load a new comparison before collecting another answer.");const assistant=assistantForURL(sourceURL);if(!assistant||assistant!==(state.binding.packet.assistant??"gemini"))throw new Error("Select the answer in the matching official Gemini or Meta AI web app. Other pages are not read.");
   const error=answerError(selection,state.binding.packet.destination);if(error)throw new Error(error);if(state.pending&&state.pending.text!==selection.trim())throw new Error("An answer is already held for review. Send it or discard it before selecting another.");
   if(state.pending)return state;
   return await write({...state,pending:{text:selection.trim(),assistant,destination:state.binding.packet.destination,requestId:state.pending?.requestId??crypto.randomUUID()},receipt:null,notice:"Selected text is held locally. Review the channel and answer before sending it to CreatorCrew."});}),
  import:()=>enqueue(async()=>{const state=await read();if(!state.binding||!state.pending)throw new Error("Load a brief and select an answer first.");if(state.receipt?.status==="uncertain")throw new Error("The last delivery is uncertain. Check CreatorCrew and use Check saved status before another send.");
   const tab=await api.tabs.get(state.binding.tabId);const packet=await packetFrom(tab,state.binding.transport);const old=state.binding.packet;
   if(packet.draftId!==old.draftId||packet.channelId!==old.channelId||packet.nonce!==old.nonce||packet.version!==old.version||packet.destination!==old.destination||packet.prompt!==old.prompt||(packet.assistant??"gemini")!==(old.assistant??"gemini"))throw new Error("The CreatorCrew brief changed or was refreshed. Return to that exact tab and reload its prepared brief before sending.");
   if(packet.handoff)throw new Error("This brief is already handed off. Create a fresh comparison for changes.");
   if(state.receipt?.status==="preview_ready")return state;
   const transfer={protocol:1,requestId:state.pending.requestId,draftId:packet.draftId,channelId:packet.channelId,version:packet.version,nonce:packet.nonce,destination:packet.destination,assistant:state.pending.assistant??"gemini",answer:state.pending.text};
   // Persist uncertainty before crossing the tab boundary; a suspended worker must not blindly replay.
   await write({...state,receipt:{status:"uncertain"},notice:"Sending for website review. Saving and handoff remain separate."});
   let receipt;try{if(state.binding.transport==="content")receipt=await api.tabs.sendMessage(tab.id,{type:"creatorcrew-deliver",transfer});else{const rows=await api.scripting.executeScript({target:{tabId:tab.id},func:deliverForReview,args:[transfer]});receipt=rows?.[0]?.result;}}catch{receipt=null;}
   if(!receipt||!["preview_ready","rejected"].includes(receipt.status))receipt={status:"uncertain",message:"Delivery could not be confirmed. Check CreatorCrew before another send."};
   const next=await write({...state,receipt,notice:receipt.status==="preview_ready"?"Answer is waiting in CreatorCrew's review card. It is not saved or handed off yet.":receipt.message??"The website rejected this answer."});
   if(receipt.status==="preview_ready")await api.tabs.update(tab.id,{active:true});return next;}),
  status:()=>enqueue(async()=>{const state=await read();if(!state.binding)throw new Error("Load a brief first.");const packet=await packetFrom(await api.tabs.get(state.binding.tabId),state.binding.transport);const status=await matchingStatus(packet,state.binding.packet,state.pending);
   // A status read does not authorize replaying an uncertain transfer.
   return await write({...state,notice:status.message,savedStatus:status.status});}),
  complete:(packet,tabId)=>enqueue(async()=>{
   const state=await read(),old=state.binding?.packet;
   if(packetError(packet)||state.binding?.tabId!==tabId||!old||packet.draftId!==old.draftId||packet.channelId!==old.channelId||packet.nonce!==old.nonce||packet.prompt!==old.prompt||packet.destination!==old.destination||(packet.assistant??"gemini")!==(old.assistant??"gemini")||packet.version<=old.version)throw new Error("Saved result does not match this task. Recovery text kept.");
   const status=await matchingStatus(packet,old,state.pending);
   if(!["saved","handed_off","saved_not_selected"].includes(status.status))return{completed:false};
   await write({...state,binding:{...state.binding,packet},pending:null,receipt:null,savedStatus:status.status,notice:"Answer saved in CreatorCrew. Ready for your next task."});return{completed:true};
  }),
  launch:(expected,tabId)=>enqueue(async()=>{
   const state=await read(),binding=state.binding;
   if(!binding||binding.tabId!==tabId||binding.transport!=="content")throw new Error("Reconnect this task on CreatorCrew first.");
   const packet=await packetFrom(await api.tabs.get(tabId),"content");
   if(packetError(expected)||packet.draftId!==expected.draftId||packet.channelId!==expected.channelId||packet.nonce!==expected.nonce||packet.version!==expected.version||packet.destination!==expected.destination||packet.prompt!==expected.prompt||(packet.assistant??"gemini")!==(expected.assistant??"gemini"))throw new Error("This task changed. Reopen its current version.");
   const old=binding.packet;if(packet.draftId!==old.draftId||packet.nonce!==old.nonce||packet.version!==old.version||packet.prompt!==old.prompt||packet.handoff)throw new Error("This task was replaced or already used.");
   if(state.pending)throw new Error("Review or discard your returned answer before opening another task.");
   const key=[packet.draftId,packet.nonce,packet.version,packet.destination,packet.assistant??"gemini"].join(":");
   if(state.launch?.key===key&&state.launch.status==="opened")return{opened:true,copiedPreviously:true,alreadyOpened:true};
   if(state.launch?.key===key&&state.launch.status==="uncertain")throw new Error("The earlier open was not confirmed. Check the assistant tab; use the panel for a deliberate recovery.");
   await write({...state,launch:{key,status:"copying"}});
   let copied;try{copied=await api.tabs.sendMessage(tabId,{type:"creatorcrew-copy",expected:packet});}catch{copied=null;}
   if(!copied?.copied){await write({...state,launch:{key,status:"manual"},notice:"Your task is ready. Use Copy & open in this panel."});throw new Error("Your task is ready. Click Copy & open in the Companion panel.");}
   await write({...state,launch:{key,status:"uncertain"},notice:"Prompt copied. Opening your assistant; no AI message has been sent."});
   const assistant=packet.assistant??"gemini";let tab;
   try{tab=await api.tabs.create({url:ASSISTANT_URLS[assistant]});}catch{throw new Error("Prompt copied, but opening was not confirmed. Check your tabs before using the panel.");}
   await write({...state,launch:{key,status:"opened",assistantTabId:tab?.id},notice:`Prompt copied and ${assistant==="meta_ai"?"Meta AI":"Gemini"} opened. Paste and press Send there, then return the selected answer.`});return{opened:true,copied:true};
  }),
  openAssistant:async()=>{const state=await read();if(!state.binding)throw new Error("Connect a CreatorCrew brief first.");const assistant=state.binding.packet.assistant??"gemini";if(!Object.hasOwn(ASSISTANT_URLS,assistant))throw new Error("Unknown assistant.");return await api.tabs.create({url:ASSISTANT_URLS[assistant]});},
  openGemini:async()=>await api.tabs.create({url:`${GEMINI_ORIGIN}/app`}),
  openCreator:async()=>{const state=await read();let assistant="gemini";if(!state.binding){const[tab]=await api.tabs.query({active:true,currentWindow:true});assistant=assistantForURL(tab?.url)??"gemini";}return await api.tabs.create({url:state.binding?.packet.returnUrl??`${CREATOR_ORIGIN}/settings/assistant?assistant=${assistant}`});},
  discard:()=>enqueue(async()=>{const state=await read();return await write({...state,pending:null,receipt:null,savedStatus:null,notice:"Selected text cleared from the companion. Website drafts are unchanged."});}),
  clear:()=>enqueue(async()=>{await api.storage.session.remove(KEY);return await read();}),
 };
}
