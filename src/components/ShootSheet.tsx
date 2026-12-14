"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {Copy,Download,Printer,CheckCircle2,RotateCcw,Smartphone} from "lucide-react";
import {callSheetText,type CallSheet} from "@/domain/call-sheet";
import {TeleprompterShootMode} from "./TeleprompterShootMode";
import "./shoot-sheet.css";
function beatsKey(projectId: string, sheet: CallSheet) {
  let hash = 0;
  for (const b of sheet.beats) {
    for (let i = 0; i < b.say.length; i++) {
      hash = ((hash << 5) - hash + b.say.charCodeAt(i)) | 0;
    }
  }
  return `shoot_beats_${projectId}_${sheet.beats.length}_${Math.abs(hash)}`;
}

export function ShootSheet({sheet,projectId,preview=false}:{sheet:CallSheet;projectId:string;preview?:boolean}){
  const[message,setMessage]=useState("");
  const[showTeleprompter,setShowTeleprompter]=useState(false);
  const[checkedBeats,setCheckedBeats]=useState<Record<number,boolean>>({});
  const storageKey = beatsKey(projectId, sheet);
  useEffect(()=>{
    try{
      const saved=localStorage.getItem(storageKey);
      if(saved)setCheckedBeats(JSON.parse(saved));
      else setCheckedBeats({});
    }catch{}
  },[storageKey]);
  const toggleBeat=(index:number)=>{
    setCheckedBeats(prev=>{
      const next={...prev,[index]:!prev[index]};
      try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{}
      return next;
    });
  };
  const resetBeats=()=>{
    setCheckedBeats({});
    try{localStorage.removeItem(storageKey);}catch{}
  };
  const filmedCount=Object.values(checkedBeats).filter(Boolean).length;
  async function copy(){try{await navigator.clipboard.writeText(callSheetText(sheet));setMessage("Shoot sheet copied. Paste it into your own notes or WhatsApp.");}catch{setMessage("Copy unavailable. Download the text or select the sheet below.");}}
  function download(){const url=URL.createObjectURL(new Blob([callSheetText(sheet)],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="ViralInfluencers-shoot-sheet.txt";a.click();URL.revokeObjectURL(url);}
  return <>
    {showTeleprompter && (
      <TeleprompterShootMode
        sheet={sheet}
        projectId={projectId}
        checkedBeats={checkedBeats}
        onToggleBeat={toggleBeat}
        onResetBeats={resetBeats}
        onClose={() => setShowTeleprompter(false)}
      />
    )}
    <main className="content call-sheet">
      <div className="call-sheet-actions">
        <Link href={`/plan?project=${projectId}`}>← Full plan</Link>
        <div>
          <button className="btn primary" onClick={() => setShowTeleprompter(true)}>
            <Smartphone size={14} /> Teleprompter / Shoot Mode
          </button>
          <button className="btn" onClick={() => void copy()}>
            <Copy size={14} /> Copy for WhatsApp
          </button>
          <button className="btn" onClick={download}>
            <Download size={14} /> Text
          </button>
          <button className="btn" onClick={() => window.print()}>
            <Printer size={14} /> Print / Save PDF
          </button>
        </div>
      </div><p className="sheet-screen-note">Uses the saved plan. Save changes in the full plan before exporting.</p>{preview&&<p className="sheet-screen-note">Fictional local preview · no account changes</p>}{message&&<p role="status" className="sheet-screen-note">{message}</p>}<article className="sheet-paper"><header><span>POCKET INFLUENCER · PHONE SHOOT SHEET</span><strong>{sheet.approved?"Saved approved plan":"DRAFT · review before shooting"}</strong><h1>{sheet.title}</h1><p>{sheet.language} · {sheet.beats.length?`${sheet.beats.length} timed beats`:"Story needs timing"}</p></header><section className="sheet-hook"><h2>Say this first</h2><p>{sheet.hook}</p></section><section><div className="sheet-section-header"><h2>Your story</h2>{sheet.beats.length>0&&<div className="sheet-progress-pill"><span>Filmed {filmedCount} / {sheet.beats.length} beats</span>{filmedCount>0&&<button type="button" className="sheet-reset-btn" onClick={resetBeats} title="Reset filmed checkmarks"><RotateCcw size={12}/> Reset</button>}</div>}</div>{sheet.beats.length?<ol className="sheet-beats">{sheet.beats.map((beat,index)=>{const isDone=Boolean(checkedBeats[index]);return <li key={index} className={isDone?"beat-done":""}><div className="sheet-beat-timing"><strong>{beat.time}</strong><button type="button" className={`beat-toggle ${isDone?"checked":""}`} onClick={()=>toggleBeat(index)} aria-label={isDone?`Beat ${index+1} filmed. Tap to unmark.`:`Mark beat ${index+1} as filmed`}>{isDone?<><CheckCircle2 size={13}/> Filmed</>:<span>Tap to tick</span>}</button></div><div><p>{beat.say}</p>{beat.show&&<p><b>Show:</b> {beat.show}</p>}</div></li>;})}</ol>:<p className="sheet-copy">{sheet.story}</p>}</section><div className="sheet-columns"><section><h2>Setup, shots & props</h2><p className="sheet-copy">{sheet.setup}</p></section><section><h2>Rules, facts & budget to confirm</h2><p className="sheet-copy">{sheet.checks}</p><h2>Earned payoff</h2><p className="sheet-copy">{sheet.payoff}</p></section></div>{sheet.edit&&<section><h2>Edit reminder</h2><p className="sheet-copy">{sheet.edit}</p></section>}<footer>From the saved plan. This sheet does not inspect footage, confirm unfilmed outcomes or approve a release.</footer></article><p className="sheet-screen-note">Use Print / Save PDF and choose Save as PDF. Short six-beat plans usually fit one page; longer plans continue so no instructions are silently removed. Copying does not send a WhatsApp message.</p></main></>;
}
