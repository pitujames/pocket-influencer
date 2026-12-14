"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import type {AssistantConnectionSummary} from "@/assistant/experience";
export function PreviousAssistantAccess({connections,now}:{connections:AssistantConnectionSummary[];now:number}){
 const router=useRouter(),[review,setReview]=useState<string|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function revoke(id:string){setBusy(true);setMessage("");try{const response=await fetch("/api/assistant/connections",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id}),signal:AbortSignal.timeout(15000)});const result=await response.json();if(!response.ok||!result.ok){setMessage("Access removal was not confirmed. Refresh the list before trying again.");return;}setReview(null);setMessage("Previous access revoked. Saved projects remain unchanged.");router.refresh();}catch{setMessage("Confirmation was interrupted. Refresh this list before repeating the action.");}finally{setBusy(false);}}
 return <section className="surface" style={{padding:24}}>{message&&<p role="status">{message}</p>}{connections.length?connections.map(item=>{
  const active=!item.revoked&&Date.parse(item.expiresAt)>now;return <article key={item.id} style={{padding:"18px 0",borderBottom:"1px solid #30394d"}}><strong>{item.label} · {item.id.slice(0,8)}</strong><p>{item.revoked?"Revoked":active?`Expires ${new Date(item.expiresAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST`:"Expired"}</p>{active&&(review===item.id?<><p>Revoke this previous private connection? Your saved work stays available.</p><button className="btn" disabled={busy} onClick={()=>void revoke(item.id)}>Confirm revoke</button><button className="btn" disabled={busy} onClick={()=>setReview(null)}>Keep access</button></>:<button className="btn" disabled={busy} onClick={()=>setReview(item.id)}>Review revoke</button>)}</article>;
 }):<p>No previous private connections are saved.</p>}</section>;
}
