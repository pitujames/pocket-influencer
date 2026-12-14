import Link from "next/link";
import {PageIntro} from "@/components/PageIntro";
import {MediaStorageSettings} from "@/components/MediaStorageSettings";
import {currentUser} from "@/lib/current-user";
import {loadMediaStorage} from "@/data/media-storage";
import {z} from "zod";
export default async function Storage({searchParams}:{searchParams:Promise<{project?:string;channel?:string;error?:string;connected?:string}>}){
  const user=await currentUser(),query=await searchParams;
  if(!user)return <main className="content"><PageIntro eyebrow="Your workspace" title="Video storage" body="Keep one master in your own Drive and track its release here."/><Link className="btn primary" href="/login">Sign in to your workspace</Link></main>;
  if(query.project&&!z.string().uuid().safeParse(query.project).success||query.channel&&!z.string().uuid().safeParse(query.channel).success)return <main className="content"><PageIntro eyebrow="Video storage" title="Project unavailable" body="Choose a project from your own workspace."/><Link href="/projects">Open Projects</Link></main>;
  const data=await loadMediaStorage(user.id,query.project,query.channel);
  return <main className="content"><PageIntro eyebrow="Your workspace" title="Video storage" body="One master. Your storage. Every posted link in its project."/>{data?<MediaStorageSettings data={data} notice={query.error?.slice(0,350)??(query.connected?"Drive identity and available storage were checked. No existing video was moved or deleted.":undefined)}/>:<section className="surface"><p>Save your Channel DNA or choose an owned project first.</p><Link className="btn" href="/foundation">Open Channel DNA</Link></section>}</main>;
}
