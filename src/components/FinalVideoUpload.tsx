"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import {uploadProjectMedia} from "./media-upload-client";
import {useVideoStorage,VideoStorageChoice} from "./VideoStorageChoice";
import { CheckCircle2, FileVideo, LoaderCircle, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";

const allowed = new Set(["video/mp4", "video/quicktime", "video/webm"]);
const maximumBytes = 2 * 1024 * 1024 * 1024;

export function FinalVideoUpload({ projectId, planApproved, videoAttached, videoName,mediaLocked=false,previewOnly=false }: {
  projectId?: string;
  planApproved: boolean;
  videoAttached: boolean;
  videoName?: string;
  mediaLocked?:boolean;
  previewOnly?:boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const transfer = useRef<AbortController|null>(null);
  const [preview,setPreview]=useState("");
  const [previewUnavailable,setPreviewUnavailable]=useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const router = useRouter();
  const storage=useVideoStorage(planApproved&&!mediaLocked&&!previewOnly?projectId:undefined);
  useEffect(()=>{setPreviewUnavailable(false);if(!file){setPreview("");return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  useEffect(()=>{transfer.current?.abort();transfer.current=null;setBusy(false);setFile(null);setProgress(0);setMessage("");return()=>transfer.current?.abort();},[projectId]);

  function choose(next?: File) {
    if (!next || busy) return;
    if (!allowed.has(next.type)) { setFile(null);setMessage("Choose an MP4, MOV or WebM video."); return; }
    if (next.size > maximumBytes) { setFile(null);setMessage("This file is over the 2 GB upload limit."); return; }
    if (!next.size) { setFile(null);setMessage("This video file is empty."); return; }
    setFile(next); setProgress(0); setMessage("");
  }

  function drop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault(); setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  async function send() {
    if (!file || !projectId || busy || mediaLocked || previewOnly || !storage.ready) return;
    setBusy(true); setMessage("");
    const controller=new AbortController();transfer.current=controller;
    try {
      await uploadProjectMedia(file,projectId,storage.provider,setProgress,undefined,controller.signal);
      if(controller.signal.aborted||transfer.current!==controller)return;
      setMessage("Video transferred. Opening Publish to check server confirmation; if it is still pending, refresh shortly. Do not upload again.");
      router.push(`/publish?project=${projectId}`);
      router.refresh();
    } catch (error) { if(transfer.current!==controller)return;setMessage(controller.signal.aborted?"Transfer stopped. Check this project's saved video before retrying; Drive can resume the same file. Nothing was published.":error instanceof Error ? error.message : "Upload could not be confirmed. Check the saved video before retrying."); }
    finally { if(transfer.current===controller){transfer.current=null;setBusy(false);} }
  }

  if (!projectId) return <section className="surface upload-card"><FileVideo size={25} /><h2>Continue a team project</h2><p className="muted">Choose an existing project with your approved plan, or start a new idea.</p><Link className="btn primary" href="/projects">Choose a project</Link><Link className="btn" href="/ideas?new=1">Start from Idea</Link></section>;
  if (!planApproved) return <section className="surface upload-card"><FileVideo size={25} /><h2>Approve the latest plan first</h2><p className="muted">The final edit must stay attached to the exact title, story and platform packages you approved.</p><Link className="btn primary" href={`/plan?project=${projectId}`}>Open this project’s plan</Link></section>;
  if(mediaLocked)return <section className="surface upload-card"><CheckCircle2 size={25}/><h2>Release video versions are locked</h2><p>{videoName??"Your base final video"} stays attached to this project. Delivery or scheduling has already started, so replacement uploads cannot change any destination. Create a new project for another release.</p><Link className="btn" href={`/publish?project=${projectId}`}>View delivery results</Link></section>;

  return <section className="surface upload-card"><span className="upload-icon"><UploadCloud size={25} /></span><span className="eyebrow">Final edited video</span><h2>{videoAttached ? "Final video attached" : "Drop the finished cut here"}</h2><p className="muted">MP4, MOV or WebM · private storage · up to 2 GB</p><VideoStorageChoice storage={storage} disabled={busy}/>{videoAttached && !file && <p className="form-message"><CheckCircle2 size={14} />{videoName || "A final video"} is ready for publishing.</p>}<input ref={input} hidden type="file" accept="video/mp4,video/quicktime,video/webm" onChange={event => choose(event.target.files?.[0])} /><button className={`drop-zone ${dragging ? "dragging" : ""}`} onClick={() => input.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>{file ? <><FileVideo size={22} /><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(1)} MB · click to replace</span></> : <><UploadCloud size={24} /><strong>{videoAttached ? "Replace final video" : "Choose or drop final video"}</strong><span>It stays private until you publish</span></>}</button>{preview&&<div className="local-video-preview"><video key={preview} src={preview} controls playsInline preload="metadata" onError={()=>setPreviewUnavailable(true)} aria-label="Selected video preview" style={{width:"100%",maxHeight:300,background:"#08090d",borderRadius:12}}/>{previewUnavailable&&<p role="alert">This browser could not preview the selected video. Check it in your video player or export a compatible MP4 before uploading.</p>}<p className="muted">Play your selected file here to check the picture, speech and music before uploading. This preview stays on your device; CreatorCrew uploads the audio already in the file.</p></div>}<button className="btn primary" disabled={!file || busy || previewOnly || !storage.ready} onClick={() => void send()}>{busy ? <><LoaderCircle className="spin" size={16} />Uploading securely…</> : <><CheckCircle2 size={16} />{videoAttached ? "Upload replacement" : "Upload & prepare publishing"}</>}</button>{busy&&<button className="btn" type="button" onClick={()=>transfer.current?.abort()}>Stop transfer</button>}{busy && <div className="upload-progress"><span style={{ width: `${progress}%` }} /><small>{progress}% uploaded</small></div>}{videoAttached && !busy && <Link className="btn" href={`/publish?project=${projectId}`}>Continue to Publish</Link>}{message && <p className="form-message" role="status">{message}</p>}</section>;
}
