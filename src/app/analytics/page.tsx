import Link from "next/link";
import {z} from "zod";
import {currentUser} from "@/lib/current-user";
import {loadChannelIntelligence} from "@/data/channel-intelligence";
import {ChannelAnalytics} from "@/components/ChannelAnalytics";
import "./analytics.css";
export const maxDuration=300;
export default async function Analytics({searchParams}:{searchParams:Promise<{channel?:string}>}){
  const user=await currentUser(),{channel}=await searchParams;
  const valid=channel===undefined||z.string().uuid().safeParse(channel).success;
  const data=user&&valid?await loadChannelIntelligence(user.id,channel):null;
  if(!data)return <main className="content"><h1>Your channel analytics</h1><p>{!user?"Sign in to see your own DNA and saved analytics.":"Select a channel in your workspace with saved Channel DNA."}</p><Link className="btn primary" href={!user?"/login":"/foundation"}>{!user?"Sign in":"Review Channel DNA"}</Link></main>;
  return <ChannelAnalytics data={data}/>;
}
