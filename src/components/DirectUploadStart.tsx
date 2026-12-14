"use client";
import Link from "next/link";
import { useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { createDirectUploadAction } from "@/app/actions/direct-publish";
import { Sparkles, ArrowLeft } from "lucide-react";

const QUICK_PRESETS=[
  {
    label:"₹500 Thane Street Food Battle",
    title:"₹500 Thane Street Food Battle: Loser Pays the Bill!",
    desc:"Location: Thane street stall. Prathmesh challenges a friend to a food taste test under ₹500 budget. Voluntary challenge, winner gets bragging rights, loser pays actual bill on camera."
  },
  {
    label:"Subscriber's Favourite Spot",
    title:"Subscriber Took Me to Their Favourite Thane Food Spot!",
    desc:"Filmed with a TASTE & DARE subscriber at their recommended Thane food spot. Testing the top dish, real reactions, food banter, and bill suspense at the end."
  },
  {
    label:"Taste / Spice Roulette",
    title:"Extreme Taste Roulette: Best of 3 with Random Stranger!",
    desc:"Filmed at a crowded food hub in Thane. Friendly voluntary taste contest with clear comfortable rules, authentic reactions, and loser payment reveal."
  }
];

export function DirectUploadStart(){
  const router=useRouter();const requestId=useRef<string>("");const[title,setTitle]=useState("");const[description,setDescription]=useState("");const[busy,setBusy]=useState(false);const[message,setMessage]=useState("");
  const titleValid=title.trim().length>=3;
  const descValid=description.trim().length>=20;
  const canContinue=titleValid&&descValid&&!busy;

  const applyPreset=(preset:typeof QUICK_PRESETS[number])=>{
    setTitle(preset.title);
    setDescription(preset.desc);
    setMessage("");
  };

  async function start(){if(!canContinue||busy)return;setBusy(true);setMessage("");requestId.current ||= crypto.randomUUID();try{const result=await createDirectUploadAction({title:title.trim(),description:description.trim(),requestId:requestId.current});if(result.ok){router.push(`/edit?project=${result.projectId}&mode=direct`);router.refresh();}else setMessage(result.error);}catch{setMessage("Could not confirm project creation. Retry safely; the same request will not create a duplicate.");}finally{setBusy(false);}}

  return <section className="surface direct-start"><span className="eyebrow">Already edited? Start here</span><h2>Your finished video. Ready for its audience.</h2><p className="muted">No Idea or Plan required. Add the facts, upload your cut, then review titles and captions for each platform.</p><div style={{marginBottom:18}}><span style={{fontSize:11,textTransform:"uppercase",letterSpacing:"0.06em",color:"#9c85e8",fontWeight:600,display:"flex",alignItems:"center",gap:6,marginBottom:8}}><Sparkles size={13}/> 1-Tap TASTE & DARE Presets</span><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{QUICK_PRESETS.map((preset,i)=><button type="button" key={i} className="btn" style={{fontSize:11,padding:"6px 10px",background:"rgba(255,255,255,0.04)"}} onClick={()=>applyPreset(preset)}>{preset.label}</button>)}</div></div><label>Working title <small style={{color:titleValid?"#74d99f":"#8d97aa",float:"right"}}>{title.trim().length}/100 {titleValid?"✓":"(min 3 chars)"}</small><input className="input" maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} disabled={busy} placeholder="Subscriber ke favourite spot par bill battle"/></label><label>What actually happens in this video? <small style={{color:descValid?"#74d99f":"#8d97aa",float:"right"}}>{description.trim().length}/6000 {descValid?"✓":"(min 20 chars)"}</small><textarea className="input" rows={5} maxLength={6000} value={description} disabled={busy} onChange={e=>setDescription(e.target.value)} placeholder="Location, who joins you, challenge, result, and anything the caption must mention. AI uses these facts—it does not watch the uploaded video."/></label><div style={{display:"flex",gap:12,alignItems:"center",marginTop:18,flexWrap:"wrap"}}><button className="btn primary" disabled={!canContinue} onClick={()=>void start()}>{busy?"Preparing your upload…":"Continue to video upload"}</button><Link className="btn" href="/projects"><ArrowLeft size={14}/> Cancel</Link></div>{message&&<p role="status" style={{color:"#f87171",marginTop:10,fontSize:12}}>{message}</p>}</section>;
}
