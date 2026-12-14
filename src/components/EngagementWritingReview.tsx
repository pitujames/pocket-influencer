"use client";

import {useState} from "react";
import {Copy,Check,ShieldCheck} from "lucide-react";
import type {EngagementWriting} from "@/domain/engagement-writing";

export function EngagementWritingReview({writing}:{writing:EngagementWriting}){
  const [message,setMessage]=useState("");
  const [copied,setCopied]=useState(false);
  async function copyPinned(){
    if(!writing.pinnedCommentDraft)return;
    try{await navigator.clipboard.writeText(writing.pinnedCommentDraft);setCopied(true);setMessage("Pinned-comment draft copied. Review and pin it yourself in the platform app; nothing was posted.");}
    catch{setCopied(false);setMessage("Clipboard access was blocked. Select and copy the draft text below; nothing was posted.");}
  }
  return <div className="engagement-writing-review">
    <details><summary>Why this script earns a response</summary><dl><dt>Opening promise</dt><dd>{writing.hookPromise}</dd><dt>Earned payoff</dt><dd>{writing.payoff}</dd><dt>Why someone would answer</dt><dd>{writing.commentReason}</dd></dl></details>
    {writing.pinnedCommentDraft&&<section className="engagement-pinned-draft"><small>OPTIONAL PINNED COMMENT · PRIVATE DRAFT</small><p>{writing.pinnedCommentDraft}</p><button type="button" className="btn" onClick={()=>void copyPinned()}>{copied?<Check size={13}/>:<Copy size={13}/>}Copy pinned draft</button><small>Not posted or pinned automatically. Review it for the exact published video.</small></section>}
    {writing.challengeProposal&&<details className="engagement-challenge-proposal"><summary>Optional audience challenge · needs your approval</summary><p><ShieldCheck size={13}/>This is a proposal, not an approved offer or commitment. Confirm actual resources, rules, consent and follow-through before using it publicly.</p><dl><dt>Invitation</dt><dd>{writing.challengeProposal.invitation}</dd><dt>Proposed rules</dt><dd>{writing.challengeProposal.rules}</dd><dt>Genuine follow-through</dt><dd>{writing.challengeProposal.followThrough}</dd><dt>Limits & consent</dt><dd>{writing.challengeProposal.boundaries}</dd></dl></details>}
    {message&&<p className="inline-status" role="status">{message}</p>}
  </div>;
}
