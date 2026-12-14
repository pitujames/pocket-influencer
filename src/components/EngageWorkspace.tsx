"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActivityFreshness } from "@/lib/use-activity-freshness";
import { MessageCircle, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { postReplyAction, syncEngagementAction, allowReplyRetryAction,saveReplyDraftAction } from "@/app/actions/insights";
import {displayTime} from "@/domain/display-time";
import {InsightSyncStatus} from "./InsightSyncStatus";
import type {InsightSyncReport} from "@/domain/insight-sync";
import {validEvidenceUrl} from "@/domain/idea-selection";
import {inspectReplyDraft} from "@/domain/reply-draft-quality";

type Comment = {postUrl?:string|null; syncedAt?:Date|string; replyStatus?:string; id: string; authorName: string; body: string; priority: number; replied: boolean; replyDraft: string | null; platform: string };

function ReplyCard({ item }: { item: Comment }) {
  const router = useRouter();
  const [message, setMessage] = useState(item.replyDraft ?? "");
  const [reviewing,setReviewing]=useState(false);
  const lastServerDraft = useRef(item.replyDraft ?? "");
  useEffect(() => {
    const previous = lastServerDraft.current;
    const next = item.replyDraft ?? "";
    // A sync can refresh an untouched draft, never overwrite the creator's edit.
    setMessage(current => current === previous ? next : current);
    lastServerDraft.current = next;
    setReviewing(false);
  }, [item.replyDraft]);
  const [status, setStatus] = useState("");
  const [operation,setOperation]=useState<"send"|"save"|null>(null);
  const [pending, startTransition] = useTransition();
  const needsCheck=["sending","needs_review"].includes(item.replyStatus??"");
  function post(confirmed=false) {
    if(pending||needsCheck)return;
    if(!confirmed){setReviewing(true);return;}
    if(!reviewing)return;
    setReviewing(false);
    setOperation("send");
    startTransition(async () => {
      try {const result = await postReplyAction({ commentId: item.id, message });setStatus(result.ok ? result.message : result.error);}
      catch {setStatus("The request was interrupted. Check the original comment before retrying.");}
      finally {setOperation(null);router.refresh();}
    });
  }
  function saveDraft(){
    if(pending||item.replied||needsCheck)return;setOperation("save");
    startTransition(async()=>{try{const result=await saveReplyDraftAction({commentId:item.id,message});setStatus(result.ok?result.message:result.error);}catch{setStatus("Draft save failed; your typed text is still here.");}finally{setOperation(null);router.refresh();}});
  }
  return <article className="surface comment-card">
    <header><div><strong>{item.authorName}</strong><small>{item.platform}</small></div><span className="pill">Priority {item.priority}</span></header>
    <p>{item.body}</p>
    {!item.replied&&inspectReplyDraft(item.body,message).length>0&&<p className="action-notice">This draft may contain an unapproved future promise, invitation or engagement prompt. Edit it before posting; it is not an approved creator commitment.</p>}
    {item.postUrl&&validEvidenceUrl(item.postUrl)&&<a href={item.postUrl} target="_blank" rel="noreferrer">Open original post ↗</a>}
    {item.syncedAt&&<small className="muted">Imported {displayTime(item.syncedAt)} · {item.replied?"Provider-confirmed reply":needsCheck?"Delivery needs verification":"Draft only until sent"}</small>}
    <label><span>Reply draft — review before posting</span><textarea className="input" value={message} onChange={event => setMessage(event.target.value)} disabled={item.replied || pending || reviewing} rows={3} /></label>
    {reviewing&&<section role="region" aria-label="Confirm this public reply"><p><strong>Post this public {item.platform} reply to {item.authorName}?</strong></p><p>{message}</p><button className="btn primary" disabled={pending||item.replied||needsCheck||!message.trim()||inspectReplyDraft(item.body,message).length>0} onClick={()=>post(true)}>Confirm public reply</button><button className="btn" disabled={pending} onClick={()=>setReviewing(false)}>Cancel reply</button></section>}
    {needsCheck&&!item.replied&&<p className="action-notice">Check this comment on the original platform. <button className="btn" disabled={pending} onClick={()=>{
      if(!window.confirm("Have you checked the original comment and confirmed that your reply was NOT posted?"))return;
      startTransition(async()=>{try{const result=await allowReplyRetryAction({commentId:item.id,confirmedNoReply:true});setStatus(result.ok?result.message:result.error);router.refresh();}catch{setStatus("Could not unlock retry. Refresh and try again.");}});
    }}>I checked: no reply exists · allow retry</button></p>}
    <footer><button className="btn" disabled={item.replied||needsCheck||pending||reviewing} onClick={saveDraft}>{operation==="save"?"Saving draft…":"Save draft"}</button><button className="btn primary" disabled={item.replied || needsCheck || pending || reviewing || !message.trim()||inspectReplyDraft(item.body,message).length>0} onClick={()=>post()}><Send size={14} />{item.replied ? "Reply posted" : operation==="send" ? "Posting…" : "Post this reply"}</button>{status && <p className="inline-status" role="status">{status}</p>}</footer>
  </article>;
}

export function EngageWorkspace({ projectId, projectTitle, comments, hasPublished,syncReport,nativeMode=false }: { projectId?: string; projectTitle?: string; comments: Comment[]; hasPublished: boolean;syncReport?:InsightSyncReport|null;nativeMode?:boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  useActivityFreshness({ enabled: !pending && Boolean(projectId && hasPublished) });
  if (!projectId || !projectTitle) return <section className="surface stage-empty"><MessageCircle size={22} /><h2>Select a project first</h2><p className="muted">Engagement stays attached to the published project that created it.</p><Link className="btn primary" href="/projects">Open Project Library</Link></section>;
  if (!hasPublished) return <section className="surface stage-empty"><ShieldCheck size={22} /><h2>Publish before engaging</h2><p className="muted">CreatorCrew will not invent comments. Real conversations appear after a platform confirms the post.</p><Link className="btn primary" href={`/publish?project=${projectId}`}>Review publishing</Link></section>;
  function sync(includeAI=false) { if(pending)return;if(includeAI&&!window.confirm("Generate missing reply drafts using your saved AI provider? Up to 30 comments, one AI request; provider billing/quota applies. Existing drafts are preserved. Nothing is posted."))return; startTransition(async () => { try {const result = await syncEngagementAction({ projectId,includeAI }); setStatus(result.ok ? result.message : result.error);}catch{setStatus("Comment sync was interrupted. Your saved comments are safe.");}finally{router.refresh();} }); }
  return <><section className="engage-head"><div><span className="eyebrow">Project community</span><h2>{projectTitle}</h2><p className="muted">Refresh comments, prepare a reply and review it before posting. Your saved edits stay safe.</p></div><div><button className="btn" disabled={pending} onClick={()=>sync(false)}><RefreshCw className={pending ? "spin" : ""} size={14} />{pending ? "Syncing…" : "Sync comments"}</button><Link className="btn" href={`/settings/assistant?task=engage&project=${projectId}`}>Help me reply</Link></div></section>{status && <p className="action-notice" role="status">{status}</p>}<InsightSyncStatus report={syncReport} label="Comments"/><div className="comment-list">{comments.length ? comments.map(item => <ReplyCard item={item} key={item.id} />) : <section className="surface stage-empty"><MessageCircle size={22} /><h2>No comments imported yet</h2><p className="muted">This does not prove the posts have no comments. Sync comments and check each platform&apos;s access status above.</p></section>}</div></>;
}
