"use client";
import Link from "next/link";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {ArrowUpRight,RefreshCw} from "lucide-react";
import {refreshDNAResearchAction} from "@/app/actions/channel-intelligence";
import {researchVideoRows,researchComparisons} from "@/domain/discovery-review";
import {publicOutlier,type ResearchVideo} from "@/domain/channel-intelligence";
import type {loadDNAResearchForOwner} from "@/data/dna-research";
import "./channel-intelligence.css";
import {displayDate,displayTime} from "@/domain/display-time";
type Snapshot=Awaited<ReturnType<typeof loadDNAResearchForOwner>>;
const number=(value:number|null)=>value===null?"Unavailable":value.toLocaleString("en-IN");
export function DNAResearchButton({channelId,preview=false}:{channelId:string;preview?:boolean}){
  const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  async function refresh(){
    if(busy||preview)return;
    setBusy(true);setMessage("");
    try{const result=await refreshDNAResearchAction({channelId});setMessage(result.ok?result.message:result.error);router.refresh();}
    catch{setMessage("Research confirmation was interrupted. Refresh this page before starting another run.");}finally{setBusy(false);}
  }
  return <div className="dna-research-controls"><button className="btn primary" type="button" disabled={busy||preview} onClick={()=>void refresh()}><RefreshCw size={15}/>{busy?"Finding videos from your DNA…":"Find videos from my DNA"}</button><details className="dna-research-allowance"><summary>Usage & limits</summary><small>Up to 2 YouTube searches + 6 metadata/baseline requests · existing allowance only · 15-minute cooldown. No AI or paid fallback.</small></details>{message&&<p role="status" className="discovery-message">{message}</p>}</div>;
}
export function DNAResearchFeed({snapshot,mode,platform,query,size="all",onReview}:{snapshot?:Snapshot;mode:"recent"|"outlier";platform:string;query:string;size?:string;onReview?:(video:ResearchVideo,kind:"trend"|"outlier")=>void}){
  const[visible,setVisible]=useState(6);
  if(!snapshot)return null;
  const research=snapshot.research;
  const rows=researchVideoRows(research,{mode,platform,query,size});
  const places=research?.formatIntent==="people_food_challenge"?researchVideoRows(research,{mode,platform,query,size,placeReferences:true}):[];
  const comparisons=research?researchComparisons(research):[];
  return <div className="dna-research-feed">
    {snapshot.error&&<p role="status" className="discovery-message">Latest research check: {snapshot.error} Previous saved references are preserved.</p>}
    {snapshot.status==="running"&&<p role="status">Research is running. Refresh shortly; no model or public action was started.</p>}
    {research&&<><div className="dna-feed-heading"><h3>{mode==="recent"?"References found from your DNA":"Public-view comparison candidates"}</h3><small>Checked {displayTime(research.capturedAt)} · YouTube only · {rows.length} matching reference{rows.length===1?"":"s"}</small></div>
      {(snapshot.stale||snapshot.dnaChanged)&&<p className="finding-caution">{snapshot.dnaChanged?"Your DNA changed. These are earlier-DNA references, not current recommendations.":"These references are over 24 hours old. Refresh before treating them as current."}</p>}
      <p className="finding-caution">{research.formatIntent==="people_food_challenge"?"Challenge / participant-format candidates first. Food reviews are separate below. Titles are hints; the actual game, humour and payoff still need video review.":"Public metadata matches · video review still needed."}</p><details className="research-evidence-note"><summary>What this research checked</summary><p className="finding-caution">Search matches and public metadata—not verified trends, watched-video findings or proof of what caused reach. Instagram, Facebook and Threads discovery is not queried by this button.</p></details>
      {research.warnings.map(warning=><p className="finding-caution" key={warning}>{warning}</p>)}
      {rows.length?<div className="finding-grid">{rows.slice(0,visible).map(video=>{
        const outlier=publicOutlier(video,comparisons);
        return <article className="finding-card" key={video.id}><div className="finding-source"><div><strong>{video.creator}</strong><small>YouTube · {video.durationSeconds===null?"Duration unavailable":`${Math.round(video.durationSeconds)}s video`}</small></div><a className="finding-watch" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">Watch original <ArrowUpRight size={14}/></a></div><h3>{video.title}</h3><div className="finding-badges"><span>{mode==="recent"?"DNA search reference":outlier.supported?`${outlier.multiple!.toFixed(1)}× public-view comparison · review format`:"Candidate · comparison not established"}</span><span>{video.followers===null?"Creator size unavailable":`${video.followers<100_000?"Small":"Big"} creator · ${number(video.followers)} subscribers`}</span></div><div className="finding-numbers"><span><b>{number(video.views)}</b> public views</span><span>Posted {displayDate(video.publishedAt)}</span></div><p className="finding-fit">Matched your saved DNA query: “{video.query}”. Check the actual audience, language and format before adapting.</p>{mode==="outlier"&&<><p>{outlier.count} age/duration-comparable public uploads · median {number(outlier.baseline)} views</p><p className="finding-caution">{outlier.notice}</p><details><summary>Comparison sources</summary>{comparisons.filter(item=>item.creatorId===video.creatorId&&item.id!==video.id).map(item=><p key={item.id}><a href={`https://www.youtube.com/watch?v=${item.id}`} target="_blank" rel="noopener noreferrer">{item.title}</a> · {number(item.views)} views · {displayDate(item.publishedAt)}</p>)}</details></>}<p className="finding-caution">We inspected title, publication date, duration and available public counts—not footage, private watch-time, saves or shares. An honest creative adaptation still needs review.</p>{onReview&&<button className="btn research-adapt-button" type="button" onClick={()=>onReview(video,mode==="recent"?"trend":"outlier")}>Review & adapt this video →</button>}</article>;
      })}</div>:<p>No DNA-fetched references match these filters. No source is invented to fill the page.</p>}
      {visible<rows.length&&<button className="btn" type="button" onClick={()=>setVisible(count=>count+6)}>More saved references · {rows.length-visible} remaining</button>}
      {places.length>0&&<details className="research-evidence-note"><summary>Optional food / place research · {places.length} · not challenge-format matches</summary><p>Useful for choosing a dish or venue. These have not established a participant challenge, dare, rivalry or bill payoff.</p>{places.map(video=><p key={video.id}><a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">{video.title} ↗</a></p>)}</details>}
      <p><Link className="btn" href={`/settings/assistant?task=ideas&channel=${research.channelId}`}>Develop an idea with Companion →</Link> <small>Available saved references, Channel DNA and history travel with the prepared brief. This link runs no model.</small></p>
    </>}
  </div>;
}
