"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import type {VideoStorageProvider} from "./media-upload-client";
export function useVideoStorage(projectId?:string){
  const [provider,setProvider]=useState<VideoStorageProvider>("blob"),[ready,setReady]=useState(!projectId),[driveReady,setDriveReady]=useState(false),[email,setEmail]=useState<string|null>(null),[error,setError]=useState("");
  useEffect(()=>{
    if(!projectId){setProvider("blob");setDriveReady(false);setEmail(null);setError("");setReady(true);return;}
    const controller=new AbortController();setReady(false);setError("");
    fetch(`/api/storage/drive/status?project=${encodeURIComponent(projectId)}`,{cache:"no-store",signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error();return response.json();}).then(result=>{if(controller.signal.aborted)return;const connected=Boolean(result?.enabled&&result.connected);setDriveReady(connected);setEmail(result?.email??null);setProvider(connected?"drive":"blob");setReady(true);}).catch(()=>{if(!controller.signal.aborted){setError("Storage status could not be confirmed. Refresh before uploading; no automatic fallback was selected.");setReady(false);}});
    return()=>controller.abort();
  },[projectId]);
  return{provider,setProvider,ready,driveReady,email,error};
}
export function VideoStorageChoice({storage,disabled=false}:{storage:ReturnType<typeof useVideoStorage>;disabled?:boolean}){
  return <div className="video-storage-choice"><label>Save this video in<select className="input" value={storage.provider} onChange={event=>storage.setProvider(event.target.value as VideoStorageProvider)} disabled={disabled||!storage.ready}><option value="drive" disabled={!storage.driveReady}>Google Drive · one master</option><option value="blob">CreatorCrew website storage</option></select></label>{storage.error?<p role="alert">{storage.error}</p>:!storage.ready?<p role="status">Checking storage…</p>:storage.provider==="drive"?<p>Master saved privately in {storage.email??"your connected Drive"}. CreatorCrew keeps its details and publication links; no duplicate video is stored in Vercel.</p>:<p>Uses your website’s storage allowance. <Link href="/settings/storage">Connect Google Drive</Link> to keep the master in your own storage.</p>}</div>;
}
