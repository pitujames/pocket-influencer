import {PostingAvailability} from "./PostingAvailability";
import Link from "next/link";
import type { MasterPlan } from "@/domain/contracts";
import type { PublishPlan } from "@/domain/publishing-source";
import { CrewWorkspace } from "./CrewWorkspace";
import { PublishingJourney } from "./PublishingJourney";
import type {loadRelease} from "@/data/release";
import type {MediaDestination} from "@/domain/video-renditions";
import {VideoDestinations} from "./VideoDestinations";
import type {ChannelLinks} from "@/domain/channel-links";

type Props={release?:Awaited<ReturnType<typeof loadRelease>>;releaseReady?:boolean;projectId?:string;plan?:PublishPlan|null;master?:MasterPlan|null;sourceId?:string;videoId?:string;copyId:string|null;mediaRevision?:number;mediaDestinations?:MediaDestination[];reviewed:boolean;hasVideo:boolean;pinterestCoverPathname?:string|null;connections:{platform:string;status:string}[];publications:{platform:string;status:string;externalUrl:string|null;error:string|null;scheduledFor?:Date|null}[];schedulerReady:boolean};
export function PublishingDesk(props:Props&{officialLinks?:ChannelLinks|null;nativeMode?:boolean}){
  const {projectId,plan,hasVideo,sourceId,videoId}=props;
  if(!projectId||!plan||!hasVideo||!sourceId||!videoId)return <section className="surface publish-empty"><h2>{plan?"Waiting for your final video":"Choose your starting point"}</h2><p className="muted">Bring a finished video directly, or continue your approved team plan. Upload confirmation may take a moment; refresh before uploading again.</p><Link className="btn primary" href={projectId?`/edit?project=${projectId}`:"/edit?mode=direct"}>Open video upload</Link></section>;
  return <><PostingAvailability connections={props.connections}/><section className="publish-bar"><div><span className="eyebrow">{props.master?"Team handoff":"Direct upload"}</span><h2>{plan.selectedTitle}</h2></div><span className="pill">Final video attached</span></section>{props.mediaDestinations&&<section className="surface" style={{padding:20,marginBottom:20}}><VideoDestinations projectId={projectId} items={props.mediaDestinations}/><Link className="btn" href={`/edit?project=${projectId}`}>Manage video versions</Link><p className="muted">Choose versions before delivery or scheduling starts. Changes require a new release approval; sent or uncertain destinations cannot be replaced.</p></section>}{props.master&&<details className="surface team-reference"><summary>View the approved team brief</summary><CrewWorkspace projectId={projectId} plan={props.master} view="publish"/></details>}<PublishingJourney officialLinks={props.officialLinks} nativeMode={props.nativeMode} title={plan.selectedTitle} release={props.release??null} releaseReady={props.releaseReady} key={`${sourceId}:${videoId}:${props.mediaRevision??0}:${props.copyId??"initial"}:${props.release?.id??"unapproved"}`} projectId={projectId} sourceId={sourceId} videoId={videoId} copyId={props.copyId} mediaRevision={props.mediaRevision} reviewed={props.reviewed} packages={plan.packages} connections={props.connections} posts={props.publications.map(post=>({...post,scheduledFor:post.scheduledFor?.toISOString()}))} coverPath={props.pinterestCoverPathname} schedulerReady={props.schedulerReady}/></>;
}
