import type {MediaDestination} from "@/domain/video-renditions";
import {PLATFORM_LABEL} from "@/domain/platforms";

export function VideoDestinations({projectId,items}:{projectId:string;items:MediaDestination[]}){
  return <section aria-label="Video version for each destination"><h3>Which video goes where</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12}}>{items.map(item=><article key={item.platform} style={{padding:14,border:"1px solid var(--border, #30303b)",borderRadius:12}}><strong>{PLATFORM_LABEL[item.platform]}</strong><p style={{margin:"6px 0"}}>{item.label}{item.variant?" · destination edit":" · fallback"}</p><small style={{overflowWrap:"anywhere"}}>{item.filename}</small>{item.videoId&&<details><summary>Review this exact video</summary><video controls preload="none" src={`/api/final-video?project=${projectId}&platform=${item.platform}`} style={{width:"100%",maxHeight:360,background:"#000"}}/></details>}</article>)}</div><p className="muted">These are stored uploads, not AI-verified edits. Watch each chosen cut before approving the release.</p></section>;
}
