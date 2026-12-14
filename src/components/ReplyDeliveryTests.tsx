"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {queueReplyDeliveryTestAction} from "@/app/actions/reply-tests";
import type {ReplyDeliveryTest} from "@/domain/reply-test";

export function ReplyDeliveryTests({projectId,tests,enabled,schedulerReady}:{projectId:string;tests:ReplyDeliveryTest[];enabled:boolean;schedulerReady:boolean}){
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const router=useRouter();
 const active=tests.some(test=>["pending","running","verifying"].includes(test.status));
 useEffect(()=>{if(!active)return;const timer=setInterval(()=>{if(document.visibilityState==="visible")router.refresh();},15_000);return()=>clearInterval(timer);},[active,router]);
 async function queue(platform:ReplyDeliveryTest["platform"]){
  if(busy||!confirmed)return;setBusy(true);
  try{const result=await queueReplyDeliveryTestAction({projectId,platform,confirmed});setMessage(result.ok?result.message??"Queued.":result.error??"Could not queue the test.");router.refresh();}
  catch{setMessage("Test status could not be confirmed. Refresh before trying again; never send a duplicate test.");}
  finally{setBusy(false);}
 }
 if(!tests.length)return null;
 return <details className="surface copy-controls"><summary>Advanced · Verify background reply delivery</summary>
  <p className="muted">Optional, one-time public diagnostic. CreatorCrew creates a clearly labelled automation-test comment and reply on this video's existing Facebook or Threads post. It does not create a new video post. Successful read-back proves delivery, not AI judgement.</p>
  <label className="reply-test-confirm"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/> I understand this creates one public labelled test comment and reply per selected destination.</label>
  {!enabled&&<p>Enable this video's auto replies before running a test.</p>}
  {!schedulerReady&&<p>The scheduler must be healthy before a test can run.</p>}
  <div className="reply-check-grid">{tests.map(test=><article className="reply-check" key={test.platform}><strong>{test.platform==="facebook"?"Facebook":"Threads"} · {test.status==="not_run"?"Not tested":test.status==="completed"?"Delivery verified":test.status.replaceAll("_"," ")}</strong><p>{test.message??"No diagnostic has been sent."}</p>{test.postUrl&&<a href={test.postUrl} target="_blank" rel="noreferrer">View original post</a>}<button className="btn" disabled={busy||!confirmed||!enabled||!schedulerReady||test.status!=="not_run"} onClick={()=>void queue(test.platform)}>Run one-time {test.platform==="facebook"?"Facebook":"Threads"} test</button></article>)}</div>
  {message&&<p role="status">{message}</p>}
 </details>;
}
