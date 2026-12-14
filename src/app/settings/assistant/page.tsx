import Link from "next/link";
import {AIWorkbench} from "@/components/AIWorkbench";
import {loadAIWorkbench} from "@/data/ai-workbench";
import {workbenchTaskSchema} from "@/domain/ai-workbench";
export const maxDuration=120;
export default async function AssistantPage({searchParams}:{searchParams:Promise<{task?:string;project?:string;channel?:string;draft?:string;assistant?:string;method?:string}>}){
 const query=await searchParams,data=await loadAIWorkbench({channelId:query.channel,projectId:query.project,draftId:query.draft});
 if(!data)return <main className="content"><h1>Your AI Companion workspace</h1><p>Sign in to prepare a brief for your own channel, compare answers and save private team input.</p><Link className="btn primary" href="/login">Sign in</Link></main>;
 if(!data.hasChannel)return <main className="content"><h1>{data.missing?"This channel or project is not available.":"Start with your Channel DNA."}</h1><p>{data.missing?"Choose a channel in your own workspace. No other channel was selected automatically.":"Your audience, language and filming resources will travel with each brief."}</p><Link className="btn" href={data.missing?"/settings/assistant":"/foundation"}>{data.missing?"Open my AI workspace":"Set my Channel DNA"}</Link></main>;
 const task=workbenchTaskSchema.safeParse(query.task);
 return <AIWorkbench key={data.initial?.id??`${data.channel.id}:${query.project??""}:${query.task??""}:${query.assistant??""}`} {...data} task={task.success?task.data:"ideas"} projectId={query.project} assistant={query.assistant==="meta_ai"?"meta_ai":query.assistant==="gemini"?"gemini":undefined} method={query.method==="api"?"api":query.method==="compare"?"compare":undefined}/>;
}
