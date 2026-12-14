import Link from "next/link";
import {z} from "zod";
import {currentUser} from "@/lib/current-user";
import {loadWorkspaceHub} from "@/data/workspace-hub";
import {WorkspaceHub} from "@/components/WorkspaceHub";
import "../../workspace/hub.css";
export default async function ChannelHealth({searchParams}:{searchParams:Promise<{channel?:string}>}){
 const user=await currentUser(),{channel}=await searchParams;
 if(!user)return <main className="content"><h1>Channel health</h1><p>Sign in to see your videos, growth and upcoming posts.</p><Link className="btn primary" href="/login">Sign in</Link></main>;
 const data=!channel||z.string().uuid().safeParse(channel).success?await loadWorkspaceHub(user.id,"connections",undefined,channel):{missing:true as const};
 if(!("available" in data)||!data.available)return <main className="content"><h1>Channel health</h1><p>{"empty" in data?"Add your Channel DNA to start.":"Your channel results could not be loaded. Choose your own channel or try again."}</p><Link className="btn" href="/workspace/connections">Open my channel</Link></main>;
 return <WorkspaceHub section="connections" data={data}/>;
}
