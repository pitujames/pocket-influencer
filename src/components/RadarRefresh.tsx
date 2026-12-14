"use client";
import { useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { refreshRadarAction } from "@/app/actions/radar";

export function RadarRefresh() {
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const router=useRouter();
  async function refresh() {
    if(busy)return;
    setBusy(true);setMessage("");
    try {
      const result=await refreshRadarAction();
      if(!result.ok){setMessage(result.error);return;}
      setMessage(`${result.count} reviewed opportunities ready.`);router.refresh();
    } catch {setMessage("Research was interrupted. Your saved ideas are safe; refresh and retry.");}
    finally {setBusy(false);}
  }
  return <div className="radar-refresh"><button className="btn" disabled={busy} onClick={()=>void refresh()}>{busy?<><LoaderCircle className="spin" size={14}/>Researching…</>:<><RefreshCw size={14}/>Refresh Radar</>}</button>{message&&<small role="status">{message}</small>}</div>;
}
