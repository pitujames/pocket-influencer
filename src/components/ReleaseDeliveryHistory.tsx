"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {markManualStoryAction} from "@/app/actions/release";
import type {loadRelease} from "@/data/release";
import {PLATFORM_LABEL} from "@/domain/platforms";
import {displayTime} from "@/domain/display-time";

export function ReleaseDeliveryHistory({projectId,deliveries}:{projectId:string;deliveries:NonNullable<Awaited<ReturnType<typeof loadRelease>>>["deliveries"]}){
 const router=useRouter();const [message,setMessage]=useState("");const [busy,setBusy]=useState("");
 if(!deliveries.length)return null;
 return <section className="surface journey-details" aria-label="Story and requested-link delivery"><h3>Stories & requested links</h3><p className="muted">These run separately from your main post. A failed announcement never republishes your video.</p><div className="delivery-list">{deliveries.map(job=><article key={job.id}>
  <strong>{PLATFORM_LABEL[job.platform as keyof typeof PLATFORM_LABEL]??job.platform} · {job.type==="release_story"?"Story":"Requested link"}</strong><span>{job.status.replaceAll("_"," ")}</span><small>Updated {displayTime(job.updatedAt)}</small>
  {job.output?.phase==="waiting_for_public_post"&&<p>Waiting for the main post to be publicly available. Private YouTube uploads are not announced.</p>}{job.error&&<p>{job.error}</p>}
  {job.status==="manual_action_required"&&job.type==="release_story"&&<><p>Download the approved Story and copy the confirmed episode link. Add the link sticker in the social app.</p><a className="btn" href={`/api/story-asset?project=${projectId}&job=${job.id}`}>Download approved Story</a>
   {typeof job.output?.episodeUrl==="string"&&<button className="btn" onClick={()=>void navigator.clipboard.writeText(String(job.output?.episodeUrl)).then(()=>setMessage("Confirmed link copied.")).catch(()=>setMessage("Copy unavailable; open your confirmed main post to copy its link."))}>Copy confirmed episode link</button>}
   <button className="btn" disabled={Boolean(job.output?.creatorReportedCompleteAt)||Boolean(busy)} onClick={()=>{setBusy(job.id);void markManualStoryAction({projectId,jobId:job.id}).then(result=>{setMessage(result.ok?"Recorded as creator-reported completion, not provider confirmation.":result.error);router.refresh();}).catch(()=>setMessage("Could not record completion. Refresh before retrying.")).finally(()=>setBusy(""));}}>{job.output?.creatorReportedCompleteAt?"You marked this complete":busy===job.id?"Saving…":"I finished this in the social app"}</button>
  </>}
 </article>)}</div>{message&&<p role="status">{message}</p>}</section>;
}
