import Link from "next/link";
import {loadHookStudio} from "@/data/hook-studio";
import {HookStudio} from "@/components/HookStudio";
import "./hooks.css";
import {loadAIWorkbench} from "@/data/ai-workbench";
import {AIWorkbench} from "@/components/AIWorkbench";

export const maxDuration=120;
export default async function Hooks({searchParams}:{searchParams:Promise<{draft?:string;project?:string}>}){
  const {draft,project}=await searchParams,data=await loadHookStudio(draft);
  if(!data)return <main className="content"><h1>Hook Builder</h1><p className="muted">Sign in to build an opening for your own channel.</p><Link className="btn primary" href="/login">Sign in</Link></main>;
  if(!data.hasChannel)return <main className="content"><h1>Make it sound like you.</h1><p className="muted">Save your Channel DNA so your hook fits your audience, language and style.</p><Link className="btn primary" href="/foundation">Set my Channel DNA</Link></main>;
  if(!draft){const workbench=await loadAIWorkbench({projectId:project});if(workbench?.hasChannel)return <><AIWorkbench key={workbench.initial?.id??`${workbench.channel.id}:${project??""}:hooks`} {...workbench} task="hooks" projectId={project}/>{data.saved.length>0&&<section className="content"><details><summary>Earlier saved openings</summary>{data.saved.map(item=><p key={item.id}><Link href={`/hooks?draft=${item.id}${project?`&project=${project}`:""}`}>{item.bundle.title}</Link></p>)}</details></section>}</>;}
  return <HookStudio channelName={data.name} dna={data.dna} dnaUpdatedAt={data.dnaUpdatedAt} nativeMode={data.nativeMode} saved={data.saved} initial={data.initial} missingDraft={data.missingDraft}/>;
}
