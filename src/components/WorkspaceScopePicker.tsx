"use client";
import {useRouter} from "next/navigation";
import {useTransition} from "react";
import type {WorkspaceSection} from "@/domain/workspace-sections";
export function WorkspaceScopePicker({section,channels,channelId,projects,projectId,showProjects}:{section:WorkspaceSection;channels:{id:string;name:string}[];channelId:string;projects:{id:string;title:string}[];projectId?:string;showProjects:boolean}){
 const router=useRouter(),[pending,startTransition]=useTransition();
 function change(channel:string,project?:string){const params=new URLSearchParams({channel});if(project)params.set("project",project);startTransition(()=>router.push(`/workspace/${section}?${params}`));}
 return <div className="hub-scope" aria-busy={pending}><label>Channel<select value={channelId} disabled={pending} onChange={event=>change(event.target.value)}>{channels.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>{showProjects&&<label>Video / idea<select value={projectId??""} disabled={pending} onChange={event=>change(channelId,event.target.value)}><option value="">Choose a project</option>{projects.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}{pending&&<span role="status">Opening your workspace…</span>}</div>;
}
