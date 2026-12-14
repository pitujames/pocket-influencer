"use client";
import {useState} from "react";
import {AIWorkbench} from "@/components/AIWorkbench";
import {BRIDGE_ID,IMPORT_EVENT,RECEIPT_EVENT,packetError,type CompanionPacket} from "@/domain/companion";
import {workbenchFixture} from "./ai-workbench-fixture";
export default function CompanionDemo(){
 const[notice,setNotice]=useState("Fictional web-side transfer fixture. It does not install an extension, run a Pro or save production data.");
 function simulate(stale=false){
  const value=(document.getElementById(BRIDGE_ID) as HTMLTextAreaElement|null)?.value;
  if(!value){setNotice("Choose Use with Companion to prepare the fictional brief first.");return;}
  const packet=JSON.parse(value) as CompanionPacket;if(packetError(packet,{allowPreview:true})){setNotice("The fictional packet is not ready.");return;}
  const requestId=crypto.randomUUID(),transfer={protocol:1,requestId,draftId:stale?crypto.randomUUID():packet.draftId,channelId:packet.channelId,nonce:packet.nonce,version:packet.version,destination:packet.destination,
    answer:packet.destination==="review"?"## Recommendation\nUse answer A after checking the unfilmed outcome. This is a fictional critique, not a real model judgement.\n## Evidence from both answers\nA has specific opening steps; B leaves the opening less defined.\n## Fixes before use\nConfirm the real dish, price and verdict.":"## Hook\nEk baje ki bhookh—ye Chinese neend todne layak hai?\n## First shot\nPhone fixed at chest height; show the real first bite.\n## Story\nState the question, show the order, taste honestly and explain the actual flavour.\n## Payoff\nGive the verdict after trying it, not before.\n## Confirm\nFictional selected answer. Confirm dish, venue and price before filming."};
  const receive=(event:Event)=>{if(!(event instanceof CustomEvent))return;try{const receipt=JSON.parse(event.detail);if(receipt.requestId===requestId){setNotice(`Fictional acknowledgement: ${receipt.status}. ${receipt.message??"Preview only; no save."}`);window.removeEventListener(RECEIPT_EVENT,receive);}}catch{}};
  window.addEventListener(RECEIPT_EVENT,receive);window.dispatchEvent(new CustomEvent(IMPORT_EVENT,{detail:JSON.stringify(transfer)}));
 }
 return <><section className="aiw-notice" style={{margin:20}}><strong>LOCAL COMPANION QA · fictional data</strong><p role="status">{notice}</p><button type="button" className="btn" onClick={()=>simulate()}>Simulate selected-answer return</button><button type="button" className="btn" onClick={()=>simulate(true)}>Simulate wrong-brief return</button></section><AIWorkbench {...workbenchFixture}/></>;
}
