"use client";
import Link from "next/link";
import {PlatformFeedPreview} from "./PlatformFeedPreview";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import type {PlatformPackage} from "@/domain/contracts";
import {PLATFORM_LABEL} from "@/domain/platforms";
import {publishCaption,publishDescription} from "@/integrations/publish-caption";
import {generatePublishCopyAction,savePublishCopyAction} from "@/app/actions/direct-publish";
import {PublishPlatformButton} from "./PublishPlatformButton";
import {CopyPackageButton} from "./CopyPackageButton";
import {BatchPublishButton} from "./BatchPublishButton";
import {appendOfficialLinks,type ChannelLinks} from "@/domain/channel-links";

type Post={platform:string;status:string;externalUrl:string|null;error:string|null;scheduledFor?:string|null};
export type PublishStudioProps={projectId:string;sourceId:string;videoId:string;copyId:string|null;officialLinks?:ChannelLinks|null;nativeMode?:boolean;mediaRevision?:number;reviewed:boolean;packages:PlatformPackage[];connections:{platform:string;status:string}[];posts:Post[];coverPath?:string|null;schedulerReady:boolean;releaseReady?:boolean;releasePlatforms?:string[];view?:"copy"|"delivery";onDirtyChange?:(dirty:boolean)=>void;onContinue?:()=>void};
export function PublishStudio({projectId,sourceId,videoId,copyId,reviewed,packages,connections,posts,officialLinks,nativeMode=false,coverPath,schedulerReady,releaseReady=false,releasePlatforms,view="copy",onDirtyChange,onContinue}:PublishStudioProps){
  const router=useRouter();const [items,setItems]=useState(packages);const [dirty,setDirty]=useState(false);const [resetKey,setResetKey]=useState(0);const [busy,setBusy]=useState("");const [message,setMessage]=useState("");
  const locked=posts.some(post=>!["draft","failed"].includes(post.status));
  const connectedPlatforms=packages.filter(item=>connections.some(c=>c.platform===item.platform&&c.status==="connected"));
  const [selected,setSelected]=useState(()=>connectedPlatforms[0]?.platform??packages[0]?.platform);
  const [showOther,setShowOther]=useState(connectedPlatforms.length===0);
  const visiblePlatforms=showOther?items:items.filter(item=>connectedPlatforms.some(c=>c.platform===item.platform));
  const active=visiblePlatforms.some(item=>item.platform===selected)?selected:visiblePlatforms[0]?.platform;
  useEffect(()=>onDirtyChange?.(dirty),[dirty,onDirtyChange]);
  useEffect(()=>{if(!dirty)setItems(packages);},[packages,dirty]);
  function edit(index:number,patch:Partial<PlatformPackage>){setItems(current=>current.map((item,i)=>i===index?{...item,...patch}:item));setDirty(true);setMessage("");}
  function people(index:number,patch:Partial<NonNullable<PlatformPackage["people"]>>){edit(index,{people:{mentions:[],tags:[],collaborators:[],confirmed:false,...items[index].people,...patch}});}
  async function generate(){
    if(busy||locked||nativeMode)return;
    if(!window.confirm("Generate new captions using your active AI provider? Provider charges or quota apply. This does not publish. Unsaved edits will be replaced."))return;
    setBusy("generate");setMessage("");
    try{const result=await generatePublishCopyAction({projectId});if(result.ok){setItems(result.packages.map(item=>({...item,people:items.find(old=>old.platform===item.platform)?.people})));setDirty(true);setMessage("Drafts ready. Check facts and people, then save.");}else setMessage(result.error);}catch{setMessage("Generation interrupted. Saved copy is unchanged.");}finally{setBusy("");}
  }
  async function save(){
    if(busy||locked)return;setBusy("save");setMessage("");
    try{const result=await savePublishCopyAction({projectId,sourceArtifactId:sourceId,videoArtifactId:videoId,copyId,packages:items});if(result.ok){setDirty(false);setMessage("Copy saved. Review your destinations and optional Story next.");router.refresh();}else setMessage(result.error);}catch{setMessage("Save interrupted. Refresh to verify before publishing.");}finally{setBusy("");}
  }
  const ready=reviewed&&!dirty&&!busy&&releaseReady;
  const batch=items.filter(item=>(!releasePlatforms||releasePlatforms.includes(item.platform))&&(["youtube","instagram","facebook","threads"].includes(item.platform)||item.platform==="pinterest"&&Boolean(coverPath))&&connections.some(c=>c.platform===item.platform&&c.status==="connected")&&!posts.some(post=>post.platform===item.platform&&!["draft","failed"].includes(post.status))).map(item=>item.platform);
  return <>
    {view==="copy"&&<section className="surface copy-controls"><div><span className="eyebrow">1 · Review copy</span><h2>Make every caption yours.</h2><p className="muted">Start with your connected accounts. Other destinations are available for manual export.</p></div>
      <div className="copy-buttons">{nativeMode?<div><Link className="btn" href={`/settings/assistant?task=publish&project=${projectId}`}>Titles &amp; SEO with Companion</Link><p className="muted">Use Companion for title and caption suggestions, then review and apply the chosen wording to the platform fields below. Saving a Companion brief does not approve or publish this release.</p></div>:<button className="btn" disabled={Boolean(busy)||locked} onClick={()=>void generate()}>{busy==="generate"?"Writing native copy…":"Generate titles & captions"}</button>}<button className="btn primary" disabled={Boolean(busy)||locked||(!dirty&&reviewed)} onClick={()=>void save()}>{busy==="save"?"Saving…":"Save & approve copy"}</button></div>
      {message&&<p role="status">{message}</p>}{!reviewed&&!dirty&&<p className="muted">Starter text only. Edit it manually or generate copy, then save.</p>}{dirty&&<><p role="status">Unsaved changes · save to continue.</p><button className="btn" disabled={Boolean(busy)} onClick={()=>{setItems(packages);setDirty(false);setResetKey(key=>key+1);setMessage("Unsaved copy discarded. Your saved version is unchanged.");}}>Discard copy edits</button></>}{locked&&<p className="muted">Copy is locked because delivery has started.</p>}
    </section>}
    {view==="copy"&&<details className="surface" style={{padding:18,marginBottom:18}}><summary>Include my other official channels</summary><p className="muted">Add saved profiles to this draft only. Your own-platform link is omitted. YouTube uses its description; other supported destinations use caption text. Instagram URLs are not clickable. Nothing is added to existing posts or sent without a fresh copy/release approval.</p>{officialLinks?.links.length?<><ul>{officialLinks.links.map(link=><li key={link.platform}><a href={link.url} target="_blank" rel="noopener noreferrer">{PLATFORM_LABEL[link.platform as keyof typeof PLATFORM_LABEL]}</a></li>)}</ul><button className="btn" type="button" disabled={locked||Boolean(busy)} onClick={()=>{if(!window.confirm("Insert these exact saved official profiles into your unsaved destination drafts where they fit? Review the copy and approve the release again before sending."))return;const results=items.map(item=>appendOfficialLinks(item,officialLinks));const added=results.reduce((sum,result)=>sum+result.added,0);if(added){setItems(results.map(result=>result.item));setDirty(true);}setMessage(`${added} profile link${added===1?"":"s"} inserted into drafts. ${[...new Set(results.flatMap(result=>result.skipped))].join(" ")}${added?" Review each destination before saving.":" Existing links and saved posts are unchanged."}`);}}>Add profiles to these drafts</button></>:<p>No confirmed official profiles saved yet.</p>}<p><Link href="/accounts">Review official profiles in Accounts</Link></p></details>}
    {view==="delivery"&&ready&&batch.length>0&&<BatchPublishButton projectId={projectId} platforms={batch} coverPathname={coverPath}/>}
    <details className="destination-details" open={view==="copy"||!ready}><summary>{view==="copy"?"Platform copy":"Individual destinations & delivery details"}</summary><div className="destination-picker"><div className="destination-tabs" aria-label="Platform destinations">{visiblePlatforms.map(item=><button type="button" key={item.platform} className={active===item.platform?"selected":""} aria-pressed={active===item.platform} onClick={()=>setSelected(item.platform)}>{PLATFORM_LABEL[item.platform]}{posts.find(post=>post.platform===item.platform)?.status==="published"&&<small>Confirmed</small>}</button>)}</div>{connectedPlatforms.length>0&&<button type="button" className="quiet-button" onClick={()=>setShowOther(value=>!value)}>{showOther?"Show connected accounts":"Other destinations & exports"}</button>}</div>
    {view==="delivery"&&connectedPlatforms.length===0&&<p className="action-notice">Connect an account to publish here, or copy a package for manual posting.</p>}
    <div className="publish-grid single-destination">{items.map((item,index)=>{
      const connected=connections.some(c=>c.platform===item.platform&&c.status==="connected"),post=posts.find(p=>p.platform===item.platform);
      const historical=post&&!["draft","failed"].includes(post.status);
      return <article className="surface publish-card copy-editor" key={item.platform} hidden={item.platform!==active}>
        <header><strong>{PLATFORM_LABEL[item.platform]}</strong><span className="pill">{item.platform==="snapchat"?"Manual export":connected?"Connected":"Not connected"}</span></header>
        {view==="copy"?<><label>Title<input className="input" maxLength={100} value={item.title} disabled={locked||Boolean(busy)} onChange={e=>edit(index,{title:e.target.value})}/></label>
        <label>Caption<textarea className="input" rows={5} value={item.caption} maxLength={2000} disabled={locked||Boolean(busy)} onChange={e=>edit(index,{caption:e.target.value})}/></label></>:<><h3>{item.title}</h3><p className="approved-caption">{item.platform==="youtube"?publishDescription(item):publishCaption(item)}</p><p className="muted">Approved title and {item.platform==="youtube"?"description":"caption"}</p>{item.people?.confirmed&&item.people.tags.length>0&&item.platform==="instagram"&&<p>Reel person tags: {item.people.tags.map(handle=>`@${handle}`).join(", ")}</p>}{item.platform==="youtube"&&item.keywords.length>0&&<p className="muted">Search tags: {item.keywords.join(", ")}</p>}</>}
        <details><summary>Mobile feed preview</summary><PlatformFeedPreview item={item}/></details>
        {item.platform==="threads"&&<small>Caption, mentions and hashtags: {publishCaption(item).length}/500</small>}
        {view==="copy"&&<><details><summary>Description & discovery</summary><label>Description<textarea className="input" rows={5} maxLength={4500} value={item.description??""} disabled={locked||Boolean(busy)} onChange={e=>edit(index,{description:e.target.value})}/></label><label>Hashtags (space separated)<input className="input" value={item.hashtags.join(" ")} disabled={locked||Boolean(busy)} onChange={e=>edit(index,{hashtags:e.target.value.split(" ").map(s=>s.replace(/^#/,""))})} onBlur={()=>edit(index,{hashtags:item.hashtags.filter(Boolean)})}/></label><label>Keywords (comma separated)<input className="input" value={item.keywords.join(",")} disabled={locked||Boolean(busy)} onChange={e=>edit(index,{keywords:e.target.value.split(",")})} onBlur={()=>edit(index,{keywords:item.keywords.map(s=>s.trim()).filter(Boolean)})}/></label></details>
        <details className="people-fields"><summary>People & mentions</summary><label>Caption mentions (exact handles, separated by commas)<input key={`mentions:${resetKey}`} className="input" disabled={locked||Boolean(busy)} defaultValue={item.people?.mentions.join(", ")??""} onChange={()=>setDirty(true)} onBlur={e=>people(index,{mentions:e.target.value.split(",").map(s=>s.trim().replace(/^@/,"")).filter(Boolean),confirmed:false})}/></label>
          {item.platform==="instagram"&&<label>Tag people in this Reel (exact Instagram handles)<input key={`tags:${resetKey}`} className="input" disabled={locked||Boolean(busy)} defaultValue={item.people?.tags.join(", ")??""} onChange={()=>setDirty(true)} onBlur={e=>people(index,{tags:e.target.value.split(",").map(s=>s.trim().replace(/^@/,"")).filter(Boolean),confirmed:false})}/></label>}
          <p className="muted">Caption mentions are text; clickable behaviour depends on the platform. Person tags use Instagram's publishing API and can be rejected by the person's privacy settings. Collaboration invitations are a separate action completed in the social app.</p>
          <label className="release-check"><input type="checkbox" disabled={locked||Boolean(busy)} checked={item.people?.confirmed??false} onChange={e=>people(index,{confirmed:e.target.checked})}/>I checked these handles and intend to mention or tag these people.</label>
        </details></>}
        {item.people?.confirmed&&item.people.mentions.length>0&&<p className="muted">Will append: {item.people.mentions.map(handle=>`@${handle}`).join(" ")}</p>}
        {view==="delivery"&&<footer>{item.platform==="snapchat"?<CopyPackageButton item={item}/>:!connected?<><Link className="btn" href="/settings/platforms">Connect {PLATFORM_LABEL[item.platform]}</Link><CopyPackageButton item={item}/></>:historical||ready&&(!releasePlatforms||releasePlatforms.includes(item.platform))?<PublishPlatformButton projectId={projectId} platform={item.platform} publicationStatus={post?.status} published={post?.status==="published"} publishedUrl={post?.externalUrl} scheduledFor={post?.scheduledFor} pinterestCoverPathname={coverPath} schedulerReady={schedulerReady}/>:<p className="muted">Save copy and include this destination in the approved release to unlock publishing.</p>}{post?.error&&<p className="publish-message" role="status">{post.error}</p>}</footer>}
      </article>;
    })}</div>
    </details>
    {view==="copy"&&reviewed&&!dirty&&!busy&&onContinue&&<button className="btn primary" onClick={onContinue}>Review release →</button>}
    
  </>;
}
