"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ExternalLink, Lightbulb, Link2, LoaderCircle, LockKeyhole, RadioTower, RefreshCw } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { PlatformConnectionView } from "@/data/platforms";
import {displayTime} from "@/domain/display-time";

function trendLabel(item:PlatformConnectionView){
  const label=item.channelHealth.label.toLowerCase();
  if(item.channelHealth.status!=="available")return"Learning";
  if(/active|momentum|growing/.test(label))return"Active · trend not established";
  if(/inactive|needs|slowing/.test(label))return"Needs work";
  return"Flat / learning";
}

function lastActivity(item:PlatformConnectionView){
  return item.channelHealth.metrics.find(metric=>/last upload|last post|recent/i.test(metric.label))?.value
    ??(item.channelHealth.observedAt?new Date(item.channelHealth.observedAt).toLocaleDateString("en-IN",{timeZone:"UTC",day:"numeric",month:"short"}):"Not enough data");
}

export function PlatformConnections({connections,message}:{connections:PlatformConnectionView[];message?:string}){
  const[busy,setBusy]=useState<string|null>(null),[error,setError]=useState(""),[showOthers,setShowOthers]=useState(false);
  const connected=connections.filter(item=>item.status==="connected").length;
  const attention=connections.filter(item=>item.status==="needs_attention").length;
  const otherCount=connections.filter(item=>item.status==="not_connected").length;
  const listed=connections.filter(item=>showOthers||connected+attention===0||item.status!=="not_connected");

  async function connectYouTube(){if(busy)return;setBusy("youtube");setError("");try{const result=await authClient.linkSocial({provider:"google",callbackURL:"/accounts?connected=youtube",errorCallbackURL:"/accounts",scopes:["https://www.googleapis.com/auth/youtube.readonly","https://www.googleapis.com/auth/youtube.upload","https://www.googleapis.com/auth/youtube.force-ssl","https://www.googleapis.com/auth/yt-analytics.readonly"]});if(result.error)setError(result.error.message??"YouTube permission screen could not open.");}catch{setError("YouTube permission screen could not open.");}finally{setBusy(null)}}
  function connectControl(item:PlatformConnectionView,inside=false){
    const label=item.status==="connected"?`Reconnect ${item.label}`:`Connect ${item.label}`;
    const className=inside?"manage-action":"btn primary";
    if(item.platform==="youtube")return <button className={className} disabled={!item.configured||busy!==null} onClick={()=>void connectYouTube()}>{busy==="youtube"?<LoaderCircle className="spin" size={14}/>:item.status==="connected"?<RefreshCw size={14}/>:<Link2 size={14}/>} {label}</button>;
    if(item.configured)return <a className={className} href={`/api/connect/${item.platform}/start`}>{item.status==="connected"?<RefreshCw size={14}/>:<Link2 size={14}/>} {label}</a>;
    return <button className={className} disabled><LockKeyhole size={13}/>Developer setup required</button>;
  }

  return <>
    <section className="connection-overview"><div><span className="eyebrow">Your channel</span><h1>Accounts</h1><p>Manage the platforms you use. Open a connection for permissions and setup details.</p></div></section>
    <div className="accounts-summary" aria-label="Channel network summary"><span><RadioTower size={14}/>{connected} connected</span>{attention>0&&<span className="needs-attention">{attention} need attention</span>}<small>A saved connection is not a fresh publishing test.</small></div>
    {(message||error)&&<p className={`connection-message ${error||message?.includes("failed")?"error":""}`}>{error||message}</p>}
    <div className="connection-grid advisor-grid">{listed.map(item=>{
      const connectedCard=item.status!=="not_connected";
      const guidance=item.channelHealth.guidance;
      return <article className={`connection-card advisor-card ${item.status} ${connectedCard?"":"compact"}`} key={item.platform}>
        <header><div className={`platform-orb ${item.platform}`}>{item.label.slice(0,2).toUpperCase()}</div><span className="connection-state">{item.status==="connected"?<><Check size={12}/>Connected</>:item.status==="needs_attention"?<>Needs attention</>:<>Not connected</>}</span></header>
        <div className="advisor-title"><h2>{item.label}</h2>{item.accountName&&<small>{item.accountName}</small>}</div>
        {connectedCard&&<p className="account-capabilities">{item.capabilities.join(" · ")||"Review available permissions below"}</p>}
        {item.status==="needs_attention"&&connectControl(item)}
        {connectedCard?<details className="account-activity"><summary>Activity & guidance</summary>
          <section className="advisor-finding"><small>WHAT WE FOUND</small><p>{item.channelHealth.summary}</p></section>
          <div className="advisor-signals"><div><small>LAST ACTIVITY</small><strong>{lastActivity(item)}</strong></div><div><small>TREND</small><strong>{trendLabel(item)}</strong></div></div>
          <section className={`advisor-next ${guidance?.tone??"start"}`}><Lightbulb size={15}/><div><small>TRY THIS NEXT</small><strong>{guidance?.title??(item.status==="needs_attention"?"Restore this connection":"Give us a little more data")}</strong><p>{guidance?.body??(item.status==="needs_attention"?"Reconnect the account so your team can continue reading fresh signals.":"Keep publishing. Your team will become more specific as real activity builds.")}</p></div></section>
          <div className="advisor-actions">{guidance?<Link className="btn primary" href={guidance.href}>{guidance.label}<ArrowRight size={13}/></Link>:<Link className="btn primary" href="/ideas">Find the next idea<ArrowRight size={13}/></Link>}{item.channelHealth.accountUrl&&<a href={item.channelHealth.accountUrl} target="_blank" rel="noreferrer">Open channel<ExternalLink size={12}/></a>}</div>
        </details>:<><p className="compact-pitch">Connect {item.label} when you want to use it.</p>{connectControl(item)}</>}
        <details className="manage-connection"><summary>Manage connection <ChevronDown size={13}/></summary><div>{item.accountId&&<p><span>Account ID</span><code>{item.accountId}</code></p>}{item.verifiedAt&&<p><span>Last checked</span><strong>{displayTime(item.verifiedAt)}</strong></p>}<p><span>Permissions</span><strong>{item.scopes.join(" · ")||"Not configured"}</strong></p>{connectControl(item,true)}{!item.configured&&<div className="owner-setup"><span>App-owner setup</span>{item.env.map(name=><code key={name}>{name}</code>)}<span>Callback URL</span><code>{`https://creatorcrew-studio.vercel.app${item.callback}`}</code></div>}</div></details>
      </article>})}</div>
    {connected+attention>0&&otherCount>0&&<button className="quiet-button" onClick={()=>setShowOthers(value=>!value)}>{showOthers?"Hide other platforms":`Connect another platform · ${otherCount} options`} <ChevronDown size={13}/></button>}
    <div className="workspace-toolbar"><Link href="/analytics">Review saved analytics <ArrowRight size={13}/></Link><Link href="/settings/storage">Video storage & Google Drive</Link><Link href="/settings/readiness">Channel health</Link></div>
  </>;
}
