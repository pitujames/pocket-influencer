"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
export function InsightProjectPicker({projects,current,stage}:{projects:Array<{id:string;title:string}>;current?:string;stage:"engage"|"learn"}){
 const router=useRouter();
 return <section className="surface insight-selector" aria-label="Published video navigation"><label>Published video<select className="input" aria-label="Choose published video" value={current??""} onChange={event=>{if(event.target.value)router.push(`/${stage}?project=${event.target.value}`);}}><option value="">Choose a published video</option>{projects.map(project=><option key={project.id} value={project.id}>{project.title}</option>)}</select></label><p className="muted">{projects.length} published videos. Each video's comments, replies and results stay separate.</p></section>;
}
