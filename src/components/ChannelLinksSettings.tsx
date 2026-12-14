"use client";
import {useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {saveChannelLinksAction} from "@/app/actions/channel-links";
import {PLATFORMS,PLATFORM_LABEL,type Platform} from "@/domain/platforms";
import type {SavedChannelLinks} from "@/domain/channel-links";
export function ChannelLinksSettings({channel,saved}:{channel:{id:string;name:string};saved:SavedChannelLinks|null}){
  const router=useRouter(),[record,setRecord]=useState(saved),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false);
  const [urls,setUrls]=useState<Record<string,string>>(()=>Object.fromEntries(saved?.settings.links.map(link=>[link.platform,link.url])??[]));
  const request=useRef<{text:string;id:string}|null>(null);
  async function save(){
    if(busy||!confirmed)return;
    const settings={version:1 as const,confirmed:true as const,links:PLATFORMS.filter(platform=>urls[platform]?.trim()).map(platform=>({platform,url:urls[platform].trim()}))};
    const text=JSON.stringify(settings);if(!request.current||request.current.text!==text)request.current={text,id:crypto.randomUUID()};setBusy(true);setMessage("");
    try{const result=await saveChannelLinksAction({channelId:channel.id,expectedId:record?.id??null,requestId:request.current.id,settings});if(result.ok){setRecord(result.saved);request.current=null;setConfirmed(false);setMessage("Official profile links saved. Add them explicitly to a future release draft, then review and approve its exact copy. Existing posts are unchanged.");router.refresh();}else setMessage(result.error);}catch{setMessage("Save could not be confirmed. Retry the same links before changing them.");}finally{setBusy(false);}
  }
  return <details className="surface channel-links-settings" style={{padding:22,marginTop:24}}><summary style={{cursor:"pointer"}}>Official channel links · descriptions & captions</summary><p className="muted">Save the public profiles for {channel.name}. These are not account connections or permissions. Nothing is silently appended to approved or published copy.</p><form onSubmit={event=>{event.preventDefault();void save();}} style={{display:"grid",gap:14}}>{PLATFORMS.map(platform=><label key={platform}>{PLATFORM_LABEL[platform]} profile URL<input className="input" type="url" maxLength={300} disabled={busy} value={urls[platform]??""} placeholder={platform==="youtube"?"https://www.youtube.com/@yourhandle":`Official ${PLATFORM_LABEL[platform]} public profile`} onChange={event=>{setUrls(current=>({...current,[platform]:event.target.value}));setConfirmed(false);}}/></label>)}<label className="release-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={event=>setConfirmed(event.target.checked)}/>I checked these exact public profiles and confirm they belong to this channel.</label><p className="muted">YouTube uses the description. Other destinations use caption text where supported and within limits. Instagram caption URLs are plain text, not clickable links; Pinterest destination links and native profile buttons are separate features.</p>{message&&<p role="status">{message}</p>}<button className="btn primary" disabled={busy||!confirmed}>{busy?"Saving…":"Save official profiles"}</button></form></details>;
}
