"use client";
import {upload} from "@vercel/blob/client";
import type {StorageUpload} from "@/domain/media-storage";
import {safeMediaName} from "@/domain/media-storage";
export type VideoStorageProvider="drive"|"blob";
async function request(body:unknown,signal?:AbortSignal){const response=await fetch("/api/storage/drive/uploads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});const result=await response.json();if(!response.ok)throw new Error(result.error??"Drive could not confirm this upload.");return result;}
const interrupted="Transfer stopped. Check the saved video before retrying. For Drive, choose the same file to resume the same upload.";
function sendBytes(url:string,file:File,offset:number,onProgress:(value:number)=>void,signal?:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    const xhr=new XMLHttpRequest();let settled=false,timer:ReturnType<typeof setTimeout>;
    function finish(error?:Error){if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener("abort",cancel);error?reject(error):resolve();}
    function cancel(){finish(new Error(interrupted));xhr.abort();}
    function watch(){clearTimeout(timer);timer=setTimeout(()=>{finish(new Error("No upload progress for two minutes. Retry the same file to resume from Drive's saved position; do not create a second master."));xhr.abort();},120_000);}
    if(signal?.aborted){finish(new Error(interrupted));return;}
    signal?.addEventListener("abort",cancel,{once:true});
    xhr.upload.onprogress=event=>{if(settled)return;watch();if(event.lengthComputable)onProgress(Math.round((offset+event.loaded)/file.size*100));};
    xhr.onerror=()=>finish(new Error("Drive transfer was interrupted. Retry the same file to resume; do not start a second master."));xhr.onabort=()=>finish(new Error(interrupted));
    xhr.onload=()=>finish(xhr.status===200||xhr.status===201?undefined:new Error(xhr.status===308?"Drive has only part of the file. Retry the same file to resume from its saved position.":"Drive did not confirm the video transfer. Check storage and retry the same request."));
    try{xhr.open("PUT",url);xhr.setRequestHeader("Content-Type",file.type);if(offset)xhr.setRequestHeader("Content-Range",`bytes ${offset}-${file.size-1}/${file.size}`);watch();xhr.send(offset?file.slice(offset):file);}catch{finish(new Error("Drive transfer could not start. Retry the same request after checking storage."));}
  });
}
const inMemory=new Map<string,string>();
export async function uploadProjectMedia(file:File,projectId:string,provider:VideoStorageProvider,onProgress:(value:number)=>void,rendition?:StorageUpload["rendition"],signal?:AbortSignal){
  if(signal?.aborted)throw new Error(interrupted);
  if(provider==="blob")return upload(`${rendition?"rendition":"final"}/${projectId}/${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`,file,{access:"private",handleUploadUrl:"/api/video-upload",multipart:true,abortSignal:signal,clientPayload:JSON.stringify({projectId,...(rendition?{rendition}:{})}),onUploadProgress:event=>onProgress(Math.round(event.percentage))});
  // Persist only a request identifier/file fingerprint, never a Drive session URL or token.
  const fingerprint=JSON.stringify({projectId,name:file.name,size:file.size,modified:file.lastModified,rendition}),encoded=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(fingerprint));
  const key=`creatorcrew:drive-upload:${Array.from(new Uint8Array(encoded)).map(value=>value.toString(16).padStart(2,"0")).join("")}`;
  let requestId=inMemory.get(key);try{requestId ||= localStorage.getItem(key)??undefined;}catch{}
  requestId ||= crypto.randomUUID();inMemory.set(key,requestId);try{localStorage.setItem(key,requestId);}catch{}
  const result=await request({action:"start",upload:{projectId,requestId,name:safeMediaName(file.name),size:file.size,contentType:file.type,...(rendition?{rendition}:{})}},signal);
  if(!result.complete){await sendBytes(result.sessionUrl,file,result.offset??0,onProgress,signal);}
  const confirmed=await request({action:"complete",jobId:result.jobId},signal);onProgress(100);
  if(!confirmed.approved)throw new Error("The Drive master was saved, but your project revision or delivery state changed. Refresh to review it; do not upload it again.");return confirmed;
}
