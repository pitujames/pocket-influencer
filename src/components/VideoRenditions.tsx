"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {uploadProjectMedia} from "./media-upload-client";
import {useVideoStorage,VideoStorageChoice} from "./VideoStorageChoice";
import {useBaseVideoAction} from "@/app/actions/video-renditions";
import {CONTENT_PLATFORMS,PLATFORM_LABEL,type ContentPlatform} from "@/domain/platforms";
import type {MediaDestination} from "@/domain/video-renditions";
import {VideoDestinations} from "./VideoDestinations";

export function VideoRenditions({projectId,sourceId,baseVideoId,revision,items,locked,unattached=0}:{projectId:string;sourceId:string;baseVideoId:string;revision:number;items:MediaDestination[];locked:boolean;unattached?:number}){
  const router=useRouter();
  const transfer=useRef<AbortController|null>(null);
  const storage=useVideoStorage(locked?undefined:projectId);
  const [platforms,setPlatforms]=useState<ContentPlatform[]>([]),[label,setLabel]=useState("Platform edit"),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[progress,setProgress]=useState(0);
  useEffect(()=>{transfer.current?.abort();transfer.current=null;setFile(null);setBusy(false);setMessage("");return()=>transfer.current?.abort();},[projectId]);
  async function send(){
    if(locked||busy||!file||!platforms.length||!storage.ready)return;
    if(!["video/mp4","video/quicktime","video/webm"].includes(file.type)||!file.size||file.size>2*1024*1024*1024){setMessage("Choose a non-empty MP4, MOV or WebM video up to 2 GB.");return;}
    if(label.trim().length<2){setMessage("Give this edit a short name so you can recognize it.");return;}
    const controller=new AbortController();transfer.current=controller;
    setBusy(true);setMessage("");setProgress(0);
    try{
      await uploadProjectMedia(file,projectId,storage.provider,setProgress,{platforms,label:label.trim(),baseVideoArtifactId:baseVideoId,expectedRevision:revision},controller.signal);
      if(controller.signal.aborted||transfer.current!==controller)return;
      setFile(null);setMessage("Transfer completed. Wait for server confirmation, then refresh to review the destination mapping. Do not upload twice. This does not approve or publish the video.");router.refresh();
    }catch(error){if(transfer.current!==controller)return;setMessage(controller.signal.aborted?"Transfer stopped. Refresh to check the saved mapping before trying again. Drive can resume the same file.":error instanceof Error?error.message:"Upload interrupted. Refresh to check the saved mapping before trying again.");}finally{if(transfer.current===controller){transfer.current=null;setBusy(false);}}
  }
  async function restore(){
    if(locked||busy||!platforms.length)return;
    setBusy(true);setMessage("");
    try{const result=await useBaseVideoAction({projectId,sourceId,baseVideoId,expectedRevision:revision,platforms});setMessage(result.ok?"Selected destinations now use the base video. Review and approve your complete release again; nothing was published.":result.error);if(result.ok)router.refresh();}
    catch{setMessage("The mapping update was interrupted. Refresh to verify before retrying.");}finally{setBusy(false);}
  }
  return <section className="surface" style={{padding:24,marginTop:24}}><span className="eyebrow">One project · different platform edits</span><h2>Use the right cut for each destination.</h2><p>Keep one base final video. Optionally attach a shorter, differently framed or music-safe edit to selected platforms—without creating another project.</p><VideoDestinations projectId={projectId} items={items}/>{unattached>0&&<p role="status">{unattached} earlier rendition upload{unattached===1?" was":"s were"} preserved but not activated because its source, mapping or delivery state changed. The mapping below is the active one.</p>}
    <p className="muted"><strong>Before delivery only.</strong> Adding or restoring a version requires reviewing the release again. Once any destination starts delivery or scheduling, all video versions in this project are locked. Previously published records are not merged or replaced.</p>
    {locked?<p role="status">Video versions are locked because delivery or scheduling has started. Your existing posts and selected cuts stay unchanged.</p>:<fieldset disabled={busy} style={{border:0,padding:0}}><legend>Choose destinations for this change</legend><VideoStorageChoice storage={storage} disabled={busy}/><div style={{display:"flex",flexWrap:"wrap",gap:16,margin:"12px 0"}}>{CONTENT_PLATFORMS.map(platform=><label key={platform}><input type="checkbox" checked={platforms.includes(platform)} onChange={event=>{setPlatforms(current=>event.target.checked?[...current,platform]:current.filter(item=>item!==platform));setMessage("");}}/>{" "}{PLATFORM_LABEL[platform]}</label>)}</div><label style={{display:"block",marginBottom:12}}>Edit name<input className="input" value={label} maxLength={80} onChange={event=>setLabel(event.target.value)}/></label><label style={{display:"block",marginBottom:12}}>Edited video<input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={event=>{setFile(event.target.files?.[0]??null);setMessage("");}}/></label><button className="btn primary" type="button" disabled={!file||!platforms.length||label.trim().length<2||busy||!storage.ready} onClick={()=>void send()}>{busy?`Saving… ${progress}%`:"Upload edit for selected destinations"}</button>{" "}<button className="btn" type="button" disabled={!platforms.length||busy} onClick={()=>void restore()}>Use base video for selected destinations</button></fieldset>}
    <button className="btn" type="button" disabled={busy} onClick={()=>router.refresh()} style={{marginTop:12}}>Refresh confirmed versions</button>{busy&&transfer.current&&<button className="btn" type="button" onClick={()=>transfer.current?.abort()}>Stop transfer</button>}{message&&<p role="status">{message}</p>}
  </section>;
}
