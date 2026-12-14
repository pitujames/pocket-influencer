import Link from "next/link";
import {currentUser} from "@/lib/current-user";
import {loadDiscoveryForOwner} from "@/data/discovery";
import {NicheDiscovery} from "@/components/NicheDiscovery";
import {loadDNAResearchForOwner} from "@/data/dna-research";
import {loadConnectedResearch} from "@/data/connected-research";
import "@/components/ai-workbench.css";
import "./discover.css";
export const maxDuration=120;
export default async function Discover(){
  const user=await currentUser();
  const data=user?await loadDiscoveryForOwner(user.id):null;
  if(!data)return <main className="content"><span className="eyebrow">THE NICHE DESK</span><h1>Trending & outliers, for your channel.</h1><p className="muted">{user?"Save your Channel DNA first so research fits your audience, language and region.":"Sign in to see and save research in your own private workspace."}</p><Link className="btn primary" href={user?"/foundation":"/login"}>{user?"Set my Channel DNA":"Sign in"}</Link></main>;
  const research=await loadDNAResearchForOwner(user!.id,data.channel.id);
  const connected=await loadConnectedResearch(user!.id,data.channel.id,data.channel.updatedAt);
  return <NicheDiscovery data={data} now={Date.now()} research={research} connectedReferences={connected?[connected]:[]}/>;
}
