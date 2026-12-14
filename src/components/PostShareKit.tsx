"use client";
import {useState} from "react";
import {confirmedPostUrl} from "@/domain/post-sharing";
import "./post-share-kit.css";
type Post={platform:string;status:string;externalUrl:string|null};
export function PostShareKit({title,posts}:{title:string;posts:Post[]}){
 const live=posts.flatMap(post=>{const url=post.status==="published"?confirmedPostUrl(post.platform,post.externalUrl):null;return url?[{platform:post.platform,url}]:[];});
 const [selected,setSelected]=useState("instagram"),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const active=live.find(post=>post.platform===selected)??live[0];
 if(!active)return null;
 async function copy(){try{await navigator.clipboard.writeText(active.url);setMessage("Confirmed episode link copied. Choose who to share it with.");}catch{setMessage("Clipboard unavailable. Select the link below to copy it manually.");}}
 async function share(){try{if(navigator.share)await navigator.share({title,text:title,url:active.url});else await copy();}catch(error){if(!(error instanceof DOMException&&error.name==="AbortError"))setMessage("Sharing unavailable here. Use Copy episode link instead.");}}
 async function download(){
  if(busy)return;setBusy(true);
  try{
   await document.fonts.ready;
   const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;const ctx=canvas.getContext("2d");if(!ctx)throw new Error();
   const gradient=ctx.createLinearGradient(0,0,1080,1920);gradient.addColorStop(0,"#17102d");gradient.addColorStop(1,"#07090f");ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1920);
   ctx.fillStyle="#bda2ff";ctx.fillRect(90,250,100,8);ctx.font="bold 27px Arial";ctx.fillText("NEW EPISODE",90,330);
   ctx.fillStyle="#faf7ff";ctx.font="bold 72px Arial";const words=title.split(/\s+/);let line="",y=520;
   for(const word of words){const next=line?`${line} ${word}`:word;if(ctx.measureText(next).width>900&&line){ctx.fillText(line,90,y);y+=91;line=word;}else line=next;}if(line)ctx.fillText(line,90,y);
   ctx.strokeStyle="#48405e";ctx.strokeRect(90,1260,900,190);ctx.fillStyle="#cdbaff";ctx.font="bold 34px Arial";ctx.fillText("EPISODE LINK ↓",130,1335);ctx.fillStyle="#c2bbd2";ctx.font="28px Arial";ctx.fillText("Story mein link sticker add karo",130,1395);
   ctx.fillStyle="#aaa1bd";ctx.font="25px Arial";ctx.fillText(`Watch on ${active.platform}`,90,1570);ctx.fillStyle="#75698c";ctx.font="22px Arial";ctx.fillText("Created with CreatorCrew",90,1660);
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error()),"image/png"));
   const object=URL.createObjectURL(blob),link=document.createElement("a");link.href=object;link.download=`episode-story-${active.platform}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(object),10_000);
   setMessage("1080 × 1920 Story card downloaded. Upload it in Instagram/Facebook, add the copied episode link with a link sticker, then post. Nothing was auto-published.");
  }catch{setMessage("Story export unavailable. Your published episode is unchanged; use its link below.");}finally{setBusy(false);}
 }
 return <section className="surface post-share-kit"><div><span className="eyebrow">Publish → Share</span><h2>Your episode is live. Give it a second entrance.</h2><p className="muted">Share a confirmed post link or export a Story card. You choose the recipients—CreatorCrew does not bulk-message your followers.</p></div>
  <div className="share-layout"><div className="story-preview" aria-label="Story card preview"><span>NEW EPISODE</span><strong>{title}</strong><div>EPISODE LINK ↓<small>Story mein link sticker add karo</small></div><small>Watch on {active.platform}</small></div>
   <div className="share-controls"><label>Episode link destination<select className="input" value={active.platform} onChange={event=>{setSelected(event.target.value);setMessage("");}}>{live.map(post=><option key={post.platform} value={post.platform}>{post.platform}</option>)}</select></label><a href={active.url} target="_blank" rel="noreferrer" className="share-permalink">{active.url}</a><button className="btn primary" onClick={()=>void copy()}>Copy episode link</button><button className="btn" onClick={()=>void share()}>Share to people you choose</button><button className="btn" disabled={busy} onClick={()=>void download()}>{busy?"Preparing Story…":"Download Story card"}</button><p className="muted">This quick export is manual. Upload the card in your social app and add its link sticker. Use the release review above for branded artwork, Story approval and automatic delivery availability.</p><p className="muted">With auto replies enabled, a simple “video link?” comment can receive this post's confirmed link publicly. Location replies still require separately approved venue facts.</p></div></div>
  {message&&<p role="status">{message}</p>}
 </section>;
}
