"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {saveVideoReplyContextAction} from "@/app/actions/video-replies";
import type {VideoReplyContext} from "@/domain/video-replies";

export function VideoReplyFacts({projectId,context}:{projectId:string;context:VideoReplyContext|null}){
 const [venueName,setVenue]=useState(context?.venueName??""),[mapsUrl,setMaps]=useState(context?.mapsUrl??""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const router=useRouter();
 async function save(enabled:boolean){
  if(busy)return;setBusy(true);
  try{const result=await saveVideoReplyContextAction(enabled?{projectId,enabled,venueName,mapsUrl,confirmed}:{projectId,enabled});setMessage(result.ok?result.message??"Saved.":result.error??"Could not save.");if(result.ok){setConfirmed(false);router.refresh();}}
  catch{setMessage("Could not confirm the save. Refresh and check before trying again.");}finally{setBusy(false);}
 }
 return <details className="surface copy-controls"><summary>Video facts · {context?"Venue replies ready":"Add a location reply"}</summary>
  <p className="muted">Only the actual public venue shown in this finished video. Never your home or private address. DNA location and Radar suggestions are not treated as filming facts. Leave this empty for an intro or a video without a venue.</p>
  <label>Venue shown in this video<input className="input" value={venueName} maxLength={120} onChange={event=>setVenue(event.target.value)}/></label>
  <label>Google Maps or Google venue share link<input className="input" type="url" value={mapsUrl} maxLength={450} placeholder="https://share.google/… or https://maps.app.goo.gl/…" onChange={event=>setMaps(event.target.value)}/></label>
  <p className="muted">Open the link yourself and check the actual public venue before confirming. A Google short link is stored exactly as supplied; CreatorCrew does not resolve or independently verify its destination.</p>
  <label className="reply-test-confirm"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/> I confirm this is the actual public venue in this video and approve sharing this link in location replies.</label>
  <p className="muted">With this video's auto replies enabled and the background worker healthy, simple “LOC” or “location?” requests get the exact venue and link without an AI request. Compound questions and complaints remain for review. Saving facts alone does not enable delivery. Replacing the video or its approved source requires confirming these facts again.</p>
  <button className="btn" disabled={busy||!confirmed||!venueName.trim()||!mapsUrl.trim()} onClick={()=>void save(true)}>Save approved venue reply</button>
  {context&&<><p>Approved reply: 📍 {context.venueName} · {context.mapsUrl}</p><button className="btn" disabled={busy} onClick={()=>void save(false)}>Disable venue replies</button></>}
  {message&&<p role="status">{message}</p>}
 </details>;
}
