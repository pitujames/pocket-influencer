"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {PublishStudio,type PublishStudioProps} from "./PublishStudio";
import {ReleaseReview} from "./ReleaseReview";
import {ReleaseDeliveryHistory} from "./ReleaseDeliveryHistory";
import type {loadRelease} from "@/data/release";
import {initialPublishingStep,canOpenPublishingStep,type PublishingStep} from "@/domain/publishing-journey";
import {ArrowLeft} from "lucide-react";
import styles from "./release-studio.module.css";

type Props=PublishStudioProps&{title:string;release:Awaited<ReturnType<typeof loadRelease>>};
export function PublishingJourney(props:Props){
  const started=props.posts.some(post=>!["draft","failed"].includes(post.status));
  const [step,setStep]=useState<PublishingStep>(()=>initialPublishingStep({reviewed:props.reviewed,releaseReady:props.releaseReady??false,deliveryStarted:started}));
  const [copyDirty,setCopyDirty]=useState(false),[storyDirty,setStoryDirty]=useState(false);
  const state={reviewed:props.reviewed,releaseReady:props.releaseReady??false,deliveryStarted:started,dirty:copyDirty||storyDirty};
  useEffect(()=>{
    if(!state.dirty)return;
    const beforeUnload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    const leave=(event:MouseEvent)=>{
      const anchor=event.target instanceof Element?event.target.closest("a[href]"):null;
      if(!(anchor instanceof HTMLAnchorElement)||anchor.hasAttribute("download")||anchor.target==="_blank"||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
      const next=new URL(anchor.href,window.location.href);
      if(next.href===window.location.href||next.protocol!=="http:"&&next.protocol!=="https:")return;
      if(!window.confirm("Leave this page and discard your unsaved release edits? Your last saved version will remain unchanged.")){event.preventDefault();event.stopPropagation();}
    };
    window.addEventListener("beforeunload",beforeUnload);document.addEventListener("click",leave,true);
    return()=>{window.removeEventListener("beforeunload",beforeUnload);document.removeEventListener("click",leave,true);};
  },[state.dirty]);
  const steps:[PublishingStep,string,string][]=[["copy","Review copy","Titles, captions and people"],["story","Review release","Platforms & optional Story"],["publish","Publish","Choose where and when"]];
  return <section className={`publishing-journey ${styles.journey}`} aria-label="Your release, step by step">
    <nav className="release-steps" aria-label="Release steps">{steps.map(([id,label,detail],index)=><button key={id} type="button" aria-current={step===id?"step":undefined} disabled={step!==id&&!canOpenPublishingStep(id,state)} onClick={()=>setStep(id)}><span>{index+1}</span><div><strong>{label}</strong><small>{detail}</small></div>{((id==="copy"&&props.reviewed)||(id==="story"&&props.releaseReady))&&<em>Saved</em>}</button>)}</nav>
    <p className="journey-instruction" role="status">{step==="copy"?"Check one destination at a time. Save your copy when it feels right.":step==="story"?"Your copy is saved. Choose the platforms and approve your release. A Story is optional.":started?"Your delivery results are below. Each destination keeps its own status.":"Your release is approved. Choose a destination and its visibility before sending."}</p>
    {step==="story"&&props.release?<ReleaseReview projectId={props.projectId} sourceId={props.sourceId} videoId={props.videoId} copyId={props.copyId} mediaRevision={props.mediaRevision} title={props.title} packages={props.packages} release={props.release} reviewed={props.reviewed} schedulerReady={props.schedulerReady} onDirtyChange={setStoryDirty} connections={props.connections}/>:step==="story"?<p role="status">Refresh to load the announcement review for this video.</p>:null}
    <div hidden={step==="story"}><PublishStudio {...props} releasePlatforms={props.release?.id?props.release.destinations.map(item=>item.platform):undefined} view={step==="publish"?"delivery":"copy"} onDirtyChange={setCopyDirty} onContinue={()=>setStep("story")}/></div>
    {step==="publish"&&props.release&&<ReleaseDeliveryHistory projectId={props.projectId} deliveries={props.release.deliveries}/>}
    {step==="story"&&!storyDirty&&<button className={`btn ${styles.back}`} onClick={()=>setStep("copy")}><ArrowLeft size={15} aria-hidden="true"/>Back to copy</button>}
    {props.posts.some(post=>post.status==="published")&&step==="publish"&&<Link className="btn primary" href={`/engage?project=${props.projectId}`}>Continue to Engage →</Link>}
  </section>;
}
