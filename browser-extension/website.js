// The only automatic page helper: the official CreatorCrew workspace, top frame only.
// No network, provider login, form scraping or model invocation.
(()=>{
 if(window!==window.top||location.origin!=="https://creatorcrew-studio.vercel.app")return;
 const allowed=()=>["/settings/assistant","/hooks"].includes(location.pathname);
 const REQUEST="creatorcrew:companion-request",RESPONSE="creatorcrew:companion-response";
 const uuid=value=>typeof value==="string"&&/^[0-9a-f-]{36}$/i.test(value);
 let connecting=false;
 window.addEventListener(REQUEST,event=>{
  if(!allowed())return;
  if(!(event instanceof CustomEvent)||typeof event.detail!=="string"||event.detail.length>1500000)return;
  let input;try{input=JSON.parse(event.detail);}catch{return;}
  if(!uuid(input?.requestId)||!["presence","open","connect","launch","complete"].includes(input.command))return;
  const reply=result=>window.dispatchEvent(new CustomEvent(RESPONSE,{detail:JSON.stringify({requestId:input.requestId,command:input.command,...result})}));
  if(input.command==="open"&&globalThis.navigator?.userActivation?.isActive!==true){reply({ok:false,error:"Click the assistant button to continue."});return;}
  if(input.command==="connect"&&connecting){reply({ok:false,error:"Another brief is connecting. Wait for its result."});return;}
  if(input.command==="connect")connecting=true;
  try{chrome.runtime.sendMessage({...input,type:"creatorcrew-web",...(input.command==="open"?{userGesture:true}:{})},response=>{
   if(input.command==="connect")connecting=false;
   const error=chrome.runtime.lastError;if(error||!response)reply({ok:false,error:"Companion was updated or reloaded. Refresh this CreatorCrew tab."});else reply(response);
  });}catch{connecting=false;reply({ok:false,error:"Refresh this tab after updating the companion."});}
 });
 chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id||!allowed())return;
  if(message?.type==="creatorcrew-read"){
   const value=document.getElementById("creatorcrew-companion-bridge")?.value;try{respond(value?JSON.parse(value):null);}catch{respond(null);}return;
  }
  if(message?.type==="creatorcrew-copy"){
   let packet;try{packet=JSON.parse(document.getElementById("creatorcrew-companion-bridge")?.value??"");}catch{respond({copied:false});return;}
   const expected=message.expected;
   if(!expected||!packet||packet.handoff||packet.draftId!==expected.draftId||packet.channelId!==expected.channelId||packet.nonce!==expected.nonce||packet.version!==expected.version||packet.destination!==expected.destination||(packet.assistant??"gemini")!==(expected.assistant??"gemini")||typeof packet.prompt!=="string"||packet.prompt!==expected.prompt||packet.prompt.length>200000){respond({copied:false});return;}
   Promise.resolve().then(()=>navigator.clipboard.writeText(packet.prompt)).then(()=>respond({copied:true})).catch(()=>respond({copied:false}));return true;
  }
  if(message?.type!=="creatorcrew-deliver")return;
  const transfer=message.transfer;if(!uuid(transfer?.requestId)||!uuid(transfer?.draftId)||typeof transfer.answer!=="string"||transfer.answer.length>24000){respond({status:"rejected",message:"Invalid answer transfer."});return;}
  const complete=receipt=>{clearTimeout(timer);window.removeEventListener("creatorcrew:companion-receipt",receive);respond(receipt);};
  const receive=event=>{if(!(event instanceof CustomEvent)||typeof event.detail!=="string")return;try{const receipt=JSON.parse(event.detail);if(receipt.requestId===transfer.requestId&&receipt.draftId===transfer.draftId)complete(receipt);}catch{}};
  const timer=setTimeout(()=>complete({status:"uncertain",message:"CreatorCrew did not acknowledge the preview. Check the website before retrying."}),5000);
  window.addEventListener("creatorcrew:companion-receipt",receive);
  window.dispatchEvent(new CustomEvent("creatorcrew:companion-import",{detail:JSON.stringify(transfer)}));return true;
 });
})();
