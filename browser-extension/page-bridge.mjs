// Self-contained functions: Chrome serializes them into one explicitly granted tab.
export function readPreparedBrief(){
 const field=document.getElementById("creatorcrew-companion-bridge");
 if(!field)return null;
 try{return JSON.parse(field.value??field.textContent??"");}catch{return null;}
}
export async function deliverForReview(transfer){
 return await new Promise(resolve=>{
  let complete=false;
  const finish=result=>{if(complete)return;complete=true;clearTimeout(timer);window.removeEventListener("creatorcrew:companion-receipt",receive);resolve(result);};
  const receive=event=>{try{const receipt=JSON.parse(event.detail);if(receipt.requestId===transfer.requestId&&receipt.draftId===transfer.draftId)finish(receipt);}catch{}};
  const timer=setTimeout(()=>finish({status:"uncertain",message:"No website acknowledgement. Check the CreatorCrew preview before sending again."}),5000);
  window.addEventListener("creatorcrew:companion-receipt",receive);
  window.dispatchEvent(new CustomEvent("creatorcrew:companion-import",{detail:JSON.stringify(transfer)}));
 });
}
