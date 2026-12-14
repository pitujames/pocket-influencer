import {notFound} from "next/navigation";
import Link from "next/link";
import {PublishingJourney} from "@/components/PublishingJourney";
import {AudienceStrategy} from "@/components/AudienceStrategy";
import {LearnWorkspace} from "@/components/LearnWorkspace";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
import type {MasterPlan} from "@/domain/contracts";
import {Clapperboard} from "lucide-react";
import styles from "@/components/release-studio.module.css";
import "../../publish/publish.css";
import "../../publish/publish-actions.css";
import "../../insights.css";
import "../../learn/learning-review.css";

// Local visual QA only. Never available on Vercel or in production builds.
export default async function ReleasePreview({searchParams}:{searchParams:Promise<{stage?:string}>}){
  if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)notFound();
  const {stage="copy"}=await searchParams;
  const id="00000000-0000-4000-8000-000000000001",source="00000000-0000-4000-8000-000000000002",video="00000000-0000-4000-8000-000000000003";
  const packages=CONTENT_PLATFORMS.map(platform=>({platform,title:"Can we find the hidden food stall?",caption:"One market. Two friends. A challenge worth watching.",hook:"One market. One challenge.",keywords:["food challenge","market food"],hashtags:["FoodChallenge"],cta:"Who would you bring?",sourceArtifactId:source}));
  const plan:MasterPlan={promise:"A friendly challenge with a clear payoff",language:"English",hookOptions:[],selectedHook:"Can we find the hidden food stall?",titleOptions:[],selectedTitle:"A market challenge",script:[],shoot:[],edit:{pacing:"Keep the search moving",subtitles:"Readable captions",music:"Creator-approved music",sfx:[]},packages,evidenceIds:[],audienceStrategy:{watch:{hookReason:"Show the challenge before the introduction.",progression:"Follow each clue and make the remaining time visible.",payoff:"Reveal the actual result without inventing a winner."},save:{applicable:false,reason:"No verified practical reference is supplied for this episode.",usefulMoment:""},share:{recipient:"A friend who loves food challenges",reason:"The friendly rivalry gives them a reason to join in.",moment:"An unexpected but truthful reaction."},experiment:{change:"Try one clearer opening question.",measure:"Compare same-platform average watch time after the same interval."}}};
  return <main className="content">
    <p className={styles.previewNotice} role="status"><strong>Local design preview</strong><span>Sample content and accounts · no connected services or real delivery.</span></p>
    <header className={styles.previewHeading}><div><span className="eyebrow">CreatorCrew / Publish</span><h1>One video. A complete release.</h1><p>Review the details. Make it yours. Send when you’re ready.</p></div><div className={styles.previewEpisode}><Clapperboard size={19} aria-hidden="true"/><span><small>Sample episode</small><strong>{plan.selectedTitle}</strong></span></div></header>
    <div className={styles.previewToolbar}><span>Preview state</span><nav aria-label="Local test scenarios"><Link href="?stage=copy" aria-current={stage==="copy"?"page":undefined}>Unsaved copy</Link><Link href="?stage=story" aria-current={stage==="story"?"page":undefined}>Saved copy</Link><Link href="?stage=publish" aria-current={stage==="publish"?"page":undefined}>Approved release</Link></nav></div>
    <PublishingJourney key={stage} title={plan.selectedTitle} projectId={id} sourceId={source} videoId={video} copyId={null} reviewed={stage!=="copy"} releaseReady={stage==="publish"} packages={packages} connections={[{platform:"instagram",status:"connected"},{platform:"youtube",status:"connected"}]} posts={[]} schedulerReady={false} release={{id:null,brand:"Creator channel",ready:stage==="publish",messagingActive:false,destinations:[],deliveries:[],messagingReady:false,storyPublishingEnabled:false}}/>
    <details className="surface journey-details"><summary>Inspect the planning & learning fixtures</summary><AudienceStrategy plan={plan}/><LearnWorkspace projectId={id} projectTitle="Illustrative metric availability" hasPublished snapshots={[{id:"fixture",platform:"instagram",capturedAt:new Date("2026-10-22T10:00:00Z"),sourceStatus:"illustrative fixture",metrics:{saves:0,shares:4,views:100}}]}/></details>
  </main>;
}
