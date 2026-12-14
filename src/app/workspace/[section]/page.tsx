import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {currentUser} from "@/lib/current-user";
import {workspaceSection} from "@/domain/workspace-sections";
import {loadWorkspaceHub} from "@/data/workspace-hub";
import {WorkspaceHub} from "@/components/WorkspaceHub";
import "../hub.css";
export default async function WorkspacePage({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{project?:string;channel?:string}>}){
 const section=workspaceSection((await params).section);if(!section)notFound();
 const user=await currentUser();
 if(!user)return <main className="content hub-empty"><h1>{section.title}</h1><p>Sign in to open your private creator workspace.</p><Link className="btn primary" href="/login">Continue with Google</Link></main>;
 const query=await searchParams,valid=(!query.project||z.string().uuid().safeParse(query.project).success)&&(!query.channel||z.string().uuid().safeParse(query.channel).success);
 const data=valid?await loadWorkspaceHub(user.id,section.id,query.project,query.channel):{missing:true as const};
 if("missing" in data)return <main className="content hub-empty"><h1>This project is not available.</h1><p>Choose a channel or project from your own workspace.</p><Link className="btn" href={`/workspace/${section.id}`}>Back to {section.shortTitle.toLowerCase()}</Link></main>;
 if("empty" in data)return <main className="content hub-empty"><h1>Your team starts with your channel.</h1><p>Save your niche, audience and language. They will guide every brief.</p><Link className="btn primary" href="/foundation">Set my Channel DNA</Link></main>;
 if(!data.available)return <main className="content hub-empty"><h1>Your workspace could not load.</h1><p>No sync, generation or delivery was started. Refresh to try again.</p><Link className="btn" href="/">Back home</Link></main>;
 return <WorkspaceHub section={section.id} data={data}/>;
}
