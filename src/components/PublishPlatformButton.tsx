"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, ImagePlus, LoaderCircle, Send } from "lucide-react";
import { allowPublishRetryAction } from "@/app/actions/publish-recovery";
import { cancelScheduledPublicationAction } from "@/app/actions/automation";
import { saveCloudScheduleAction } from "@/app/actions/cloud-schedule";
import Link from "next/link";
import {displayTime} from "@/domain/display-time";
import {checkYouTubeVisibilityAction} from "@/app/actions/insights";
import {checkFacebookVisibilityAction} from "@/app/actions/facebook-visibility";
import {youtubeDeliveryMessage} from "@/domain/youtube-visibility";

type Privacy = "private" | "unlisted" | "public";
type Board = { id: string; name: string };
const coverTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const coverLimit = 20 * 1024 * 1024;

export function PublishPlatformButton({ projectId, platform, published, publishedUrl, pinterestCoverPathname,scheduledFor,publicationStatus,schedulerReady=false }: {
  projectId: string;
  platform: string;
  published: boolean;
  publishedUrl?: string | null;
  pinterestCoverPathname?: string | null;
  scheduledFor?:string|null;
  publicationStatus?:string;
  schedulerReady?:boolean;
}) {
  const router = useRouter();
  const coverInput = useRef<HTMLInputElement>(null);
  const [privacy, setPrivacy] = useState<Privacy>("private");
  const [publishAt,setPublishAt]=useState("");
  const [timeZone,setTimeZone]=useState("your local time");
  const [scheduled,setScheduled]=useState(scheduledFor??"");
  const [busy, setBusy] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [checkedNoPost,setCheckedNoPost]=useState(false);
  const [url, setUrl] = useState(publishedUrl ?? "");
  const [deliveryStatus,setDeliveryStatus]=useState(publicationStatus??"");
  const [boards, setBoards] = useState<Board[]>([]);
  const [boardId, setBoardId] = useState("");
  const [coverPathname, setCoverPathname] = useState(pinterestCoverPathname ?? "");
  useEffect(()=>{setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);},[]);
  useEffect(()=>{setScheduled(scheduledFor??"");setUrl(publishedUrl??"");},[scheduledFor,publishedUrl]);
  useEffect(()=>{setDeliveryStatus(publicationStatus??"");},[publicationStatus]);

  useEffect(() => {
    if (platform !== "pinterest" || published) return;
    let active = true;
    void fetch(`/api/pinterest/boards?project=${encodeURIComponent(projectId)}`, { cache: "no-store" })
      .then(async response => {
        const body = await response.json() as { boards?: Board[]; error?: string };
        if (!response.ok) throw new Error(body.error || "Pinterest boards could not be loaded.");
        if (!active) return;
        setBoards(body.boards ?? []);
        if (body.boards?.length === 1) setBoardId(body.boards[0].id);
      })
      .catch(error => { if (active) setMessage(error instanceof Error ? error.message : "Pinterest boards could not be loaded."); });
    return () => { active = false; };
  }, [platform, projectId, published]);

  async function chooseCover(file?: File) {
    if (!file) return;
    if (!coverTypes.has(file.type)) { setMessage("Choose a JPG, PNG or WebP cover image."); return; }
    if (!file.size || file.size > coverLimit) { setMessage("Pinterest cover must be under 20 MB."); return; }
    setCoverBusy(true); setMessage("");
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const blob = await upload(`pinterest-cover/${projectId}/${safe}`, file, {
        access: "private", handleUploadUrl: "/api/pinterest-cover-upload",
        clientPayload: JSON.stringify({ projectId }), multipart: true,
      });
      setCoverPathname(blob.pathname);
      setMessage("Cover image ready.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Cover upload failed."); }
    finally { setCoverBusy(false); }
  }

  const destination=platform==="youtube"?"YouTube":platform.charAt(0).toUpperCase()+platform.slice(1);
  const timing=publishAt?`at ${new Date(publishAt).toLocaleString()} (${timeZone})`:"now";
  const visibility=platform==="youtube"?(publishAt?"Private until its scheduled public release":privacy==="private"?"Private — not publicly available":privacy==="unlisted"?"Unlisted — accessible to anyone with the link":"Public"):"Public";
  const deliveryReview=reviewing&&<section role="region" aria-label="Confirm this delivery"><p><strong>Send your approved video to {destination} {timing}?</strong></p><p>Visibility: {visibility}.</p><p>Only this destination will be sent. Any approved announcement waits for a confirmed public post.</p><button className="btn primary" disabled={busy} onClick={()=>void publish(true)}>Confirm delivery</button><button className="btn" disabled={busy} onClick={()=>setReviewing(false)}>Cancel delivery</button></section>;

  async function publish(confirmed=false) {
    if(busy)return;
    if(publishAt&&!Number.isFinite(new Date(publishAt).getTime())){setMessage("Choose a valid local date and time.");return;}
    if(!confirmed){setReviewing(true);return;}
    if(!reviewing)return;
    setReviewing(false);
    setBusy(true); setMessage("");
    try {
      if(publishAt){
        const result=await saveCloudScheduleAction({projectId,platform,publishAt:new Date(publishAt).toISOString()});
        if(!result.ok)throw new Error(result.error);setScheduled(result.scheduledFor);setDeliveryStatus("scheduled_pending");setMessage(`Saved in the cloud. Readiness check by ${displayTime(result.readyBy)}; provider scheduling is not confirmed yet.`);router.refresh();return;
      }
      const response = await fetch(`/api/publish/${platform}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, privacy, publishAt:platform==="youtube"&&publishAt?new Date(publishAt).toISOString():undefined,boardId: boardId || undefined, coverPathname: coverPathname || undefined }),
      });
      const body = await response.json() as { error?: string; url?: string; scheduledFor?:string;status?:string;message?:string };
      if (!response.ok) throw new Error(body.error || "Publishing failed.");
      setUrl(body.url || "");
      setScheduled(body.scheduledFor??"");
      setDeliveryStatus(body.status??"published");
      setMessage(body.message??"Provider confirmed the publication.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Publishing failed."); router.refresh(); }
    finally { setBusy(false); }
  }

  async function recover(){
    if(busy||!checkedNoPost)return;
    setBusy(true);setMessage("");
    try{const result=await allowPublishRetryAction({projectId,platform,confirmedNoPost:true});if(!result.ok)setMessage(result.error);else router.refresh();}
    catch{setMessage("Recovery was interrupted. Refresh before trying again.");}
    finally{setBusy(false);}
  }

  async function checkVisibility(){
    if(busy)return;setBusy(true);setMessage("");
    try{const result=await (platform==="facebook"?checkFacebookVisibilityAction:checkYouTubeVisibilityAction)({projectId});setMessage(result.ok?result.message:result.error);router.refresh();}
    catch{setMessage("Public visibility could not be checked. Your upload is unchanged; do not upload it again.");}
    finally{setBusy(false);}
  }

  if(["scheduled_pending","scheduled_processing","scheduled_ready","scheduled_native_pending"].includes(deliveryStatus))return <div className="publish-result"><p role="status">{deliveryStatus==="scheduled_ready"?"Video ready in the cloud · waiting for release time":deliveryStatus==="scheduled_native_pending"?"Uploaded · verifying the platform schedule":deliveryStatus==="scheduled_processing"?"Platform processing · readiness check pending":"Schedule saved · cloud preparation pending"}{scheduled?` · ${displayTime(scheduled)}`:""}</p><p>See the cloud release schedule below for preparation, errors and cancellation.</p>{url&&<a href={url} target="_blank" rel="noreferrer">Open saved upload</a>}</div>;
  if(platform==="facebook"&&deliveryStatus==="processing")return <div className="publish-result"><p role="status">Facebook is still processing this upload. Public release is not confirmed.</p>{url&&<a href={url} target="_blank" rel="noreferrer">Open saved upload</a>}<button className="btn" disabled={busy} onClick={()=>void checkVisibility()}>Check public status</button><p>Check this original upload; do not send a second copy.</p>{message&&<p role="status">{message}</p>}</div>;
  if(deliveryStatus==="needs_review"||deliveryStatus==="uploading")return <div className="publish-action"><p role="status">{deliveryStatus==="uploading"?"Upload in progress. Check the destination before starting another attempt.":"Confirmation interrupted. Check your platform account to avoid a duplicate post."}</p>{url&&<a href={url} target="_blank" rel="noreferrer">Open saved upload <ExternalLink size={12}/></a>}{["youtube","facebook"].includes(platform)&&url&&<button className="btn" disabled={busy} onClick={()=>void checkVisibility()}>Check public status</button>}<label><input type="checkbox" checked={checkedNoPost} onChange={event=>setCheckedNoPost(event.target.checked)}/> I checked {platform}: this video is not posted or scheduled.</label><button className="btn" disabled={busy||!checkedNoPost} onClick={()=>void recover()}>I checked: no post exists · allow retry</button>{message&&<p role="status">{message}</p>}</div>;
  if(deliveryStatus==="scheduled"&&["youtube","facebook"].includes(platform))return <div className="publish-result"><p role="status">{destination} holds this schedule{scheduled?` · ${displayTime(scheduled)}`:""}. Public release is not yet confirmed.</p><p>To change or cancel it, use the original upload in {platform==="youtube"?"YouTube Studio":"Facebook Planner"}. Closing CreatorCrew or disconnecting its worker does not cancel a platform-held schedule.</p>{url&&<a href={url} target="_blank" rel="noreferrer">Open scheduled upload <ExternalLink size={12}/></a>}{["youtube","facebook"].includes(platform)&&<button className="btn" disabled={busy} onClick={()=>void checkVisibility()}>Check public status</button>}<p>See the release timeline below for processing readiness and confirmation.</p>{message&&<p role="status">{message}</p>}</div>;
  if (published || url || scheduled || ["uploaded_private","uploaded_unlisted","processing"].includes(deliveryStatus)) return <div className="publish-result"><CheckCircle2 size={15} /><span>{scheduled?`${platform==="youtube"?"Scheduled on YouTube":"Queued for delivery"} · ${displayTime(scheduled)}`:platform==="youtube"?(published?"Saved public release · check current visibility below.":youtubeDeliveryMessage(deliveryStatus||"needs_review")):"Published · provider confirmed"}</span>{["youtube","facebook"].includes(platform)&&<button className="btn" disabled={busy} onClick={()=>void checkVisibility()}>{busy?"Checking visibility…":"Check public status"}</button>}{scheduled&&platform!=="youtube"&&<><small>{schedulerReady?"Background scheduler connected. Check here for delivery confirmation.":"Scheduler offline. Delivery may be delayed; reconnect it or cancel."}</small><button className="btn" disabled={busy} onClick={async()=>{setBusy(true);try{const result=await cancelScheduledPublicationAction({projectId,platform});if(result.ok){setScheduled("");setPublishAt("");router.refresh();}else setMessage(result.error);}catch{setMessage("Could not confirm cancellation. Refresh to check.");}finally{setBusy(false);}}}>Cancel schedule</button></>}{url && <a href={url} target="_blank" rel="noreferrer">Open {platform==="youtube"&&!published?"upload":"post"} <ExternalLink size={12} /></a>}{message&&<p role="status">{message}</p>}</div>;
  if (platform === "snapchat") return <button className="btn" disabled title="Snap Public Profile API approval is required">Snap allowlisting required</button>;
  if (platform === "pinterest") return <div className="pinterest-publish">
    <select aria-label="Pinterest board" value={boardId} onChange={event => setBoardId(event.target.value)} disabled={busy || coverBusy || reviewing}>
      <option value="">{boards.length ? "Choose board" : "No boards available"}</option>
      {boards.map(board => <option value={board.id} key={board.id}>{board.name}</option>)}
    </select>
    <input ref={coverInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void chooseCover(event.target.files?.[0])} />
    <button className="btn" disabled={busy || coverBusy || reviewing} onClick={() => coverInput.current?.click()}>{coverBusy ? <><LoaderCircle className="spin" size={15} />Uploading cover…</> : <><ImagePlus size={15} />{coverPathname ? "Replace cover" : "Add cover"}</>}</button>
    <button className="btn primary pinterest-send" disabled={busy || coverBusy || reviewing || !boardId || !coverPathname} onClick={() => void publish()}>{busy ? <><LoaderCircle className="spin" size={15} />Publishing Pin…</> : <><Send size={15} />Publish Pin now</>}</button>
    {deliveryReview}
    {message && <p className="publish-message" role="status">{message}</p>}
  </div>;
  return <div className="publish-action">
    {(platform==="youtube"||["instagram","facebook","threads"].includes(platform))&&<label>Optional release time ({timeZone})<input className="input" type="datetime-local" value={publishAt} disabled={busy||reviewing||!schedulerReady} onInput={event=>setPublishAt(event.currentTarget.value)} onChange={event=>setPublishAt(event.target.value)}/><small>{schedulerReady?"Choose at least 30 minutes ahead. Cloud preparation is checked 15 minutes before release; your PC can be closed.":"Scheduled posting needs its own verified cloud worker. Comment replies do not enable it."} <Link href="/settings/scheduler">Posting scheduler setup</Link></small></label>}
    {platform === "youtube" && <select aria-label="YouTube visibility" value={privacy} onChange={event => setPrivacy(event.target.value as Privacy)} disabled={busy||reviewing}>
      <option value="private">Private upload</option><option value="unlisted">Unlisted</option><option value="public">Public</option>
    </select>}
    <button className="btn primary" disabled={busy||reviewing} onClick={() => void publish()}>{busy ? <><LoaderCircle className="spin" size={15} />Preparing delivery…</> : <><Send size={15} />{publishAt?"Schedule video":platform==="youtube"&&privacy==="private"?"Upload privately":platform==="youtube"&&privacy==="unlisted"?"Upload unlisted":"Publish publicly now"}</>}</button>
    {deliveryReview}
    {message && <p className="publish-message" role="status">{message}</p>}
  </div>;
}
