"use client";
import Link from "next/link";
import {useState,type FormEvent} from "react";
import {saveEditorBriefAccessAction} from "@/app/actions/editor-brief-access";
import type {SavedEditorBriefAccess} from "@/domain/editor-brief-access";

export function EditorBriefAccess({projectId,enabled,saved:initialSaved,unreadableRecord=false}:{projectId:string;enabled:boolean;saved:SavedEditorBriefAccess|null;unreadableRecord?:boolean}){
  const [saved,setSaved]=useState(initialSaved),[email,setEmail]=useState(""),[acknowledged,setAcknowledged]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const active=saved?.grants.filter(grant=>grant.revokedAt===null)??[];
  async function submit(event:FormEvent){event.preventDefault();if(!enabled||!acknowledged||busy)return;await mutate({operation:"grant",email});}
  async function mutate(mutation:{operation:"grant";email:string}|{operation:"revoke";grantId:string}){
    if((!enabled&&mutation.operation==="grant")||unreadableRecord||busy)return;setBusy(true);setMessage("");
    try{const result=await saveEditorBriefAccessAction({projectId,expectedAccessId:saved?.id??null,requestId:crypto.randomUUID(),reviewAcknowledged:true,mutation});if(result.ok){setSaved(result.saved);setEmail("");setAcknowledged(false);setMessage(mutation.operation==="grant"?"Named email can now view only this project's saved handoff after verified sign-in. No email or Drive permission was sent.":"CreatorCrew brief access revoked. Revoke any separate Drive sharing in Google Drive yourself.");}else setMessage(result.error);}
    catch{setMessage("Access confirmation interrupted. Reload this page to inspect the current list before retrying. No email was sent.");}
    finally{setBusy(false);}
  }
  return <section className="surface handoff-copy"><span className="eyebrow">View-only editor brief · separate from Drive</span><h2>Share just this project's brief.</h2><p>Editors use their own verified Google login. This grants no owner workspace, AI, social account, publishing or editing permission. Drive folder access must be granted and checked separately in Google Drive.</p><Link className="btn" href={`/editor/handoff?project=${projectId}`}>Preview the view-only brief</Link>
    {!enabled&&<p className="handoff-pending">Read-only editor access is not enabled on this deployment. No one can be added here yet; no invitation or email has been sent. Existing grants can still be revoked below.</p>}
    {unreadableRecord?<p>Existing access record needs inspection. It is preserved; no changes are available.</p>:<>{enabled&&<form className="handoff-editor-form" onSubmit={event=>void submit(event)}><label>Exact Google sign-in email<input type="email" required maxLength={254} value={email} onChange={event=>{setEmail(event.target.value);setAcknowledged(false);}} disabled={busy}/></label><label className="handoff-check"><input type="checkbox" checked={acknowledged} onChange={event=>setAcknowledged(event.target.checked)} disabled={busy}/><span>I authorize this named email to read only this project's saved handoff, including its footage links. I understand this does not grant Google Drive access.</span></label><button className="btn" disabled={!acknowledged||!email||busy}>{busy?"Saving access…":"Grant this project's brief access"}</button></form>}<div className="handoff-editor-list">{active.length?active.map(grant=><div key={grant.id}><span><strong>{grant.email}</strong><small>Verified sign-in required · handoff read-only</small></span><button type="button" className="btn" disabled={busy} onClick={()=>void mutate({operation:"revoke",grantId:grant.id})}>Revoke brief access</button></div>):<p>No named editor has active brief access.</p>}</div>{enabled&&active.length>0&&<div><p>Share this page privately yourself. The link alone does not grant access:</p><code>{`/editor/handoff?project=${projectId}`}</code></div>}</>}{message&&<p role="status">{message}</p>}
  </section>;
}
