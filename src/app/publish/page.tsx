import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
import {ReviewedTeamBrief} from "@/components/ReviewedTeamBrief";
import { PageIntro } from "@/components/PageIntro";
import { PublishingDesk } from "@/components/PublishingDesk";
import { loadPublishWorkspace } from "@/data/publish";
import { replySchedulerAvailable } from "@/automation/status";
import {scheduleAccessStatus} from "@/automation/schedule-access";
import {ScheduledReleaseStatus} from "@/components/ScheduledReleaseStatus";
import { AutoReplyControl } from "@/components/AutoReplyControl";
import { loadAutoReplyPolicy } from "@/data/auto-replies";
import {PostShareKit} from "@/components/PostShareKit";
import {loadRelease} from "@/data/release";
import {currentUser} from "@/lib/current-user";
import Link from "next/link";
import "./publish.css";import "./publish-actions.css";
export const maxDuration=300;
export default async function Publish({searchParams}:{searchParams:Promise<{project?:string}>}){
 const{project}=await searchParams;const[workspace,user]=await Promise.all([loadPublishWorkspace(project),currentUser()]);
 if(!user)return <main className="content"><PageIntro eyebrow="Publish" title="Sign in to prepare your release" body="Your video, copy and connections stay in your own workspace."/><Link className="btn primary" href="/login">Sign in with Google</Link></main>;
 const[policy,release,ready,postingReady]=workspace?await Promise.all([loadAutoReplyPolicy(workspace.project.id),loadRelease(workspace.project.id),replySchedulerAvailable(workspace.project.id),scheduleAccessStatus(workspace.project.channelId).then(status=>status.ready)]):[null,null,false,false];
 return <main className="content"><VideoWorkspaceNav projectId={workspace?.project.id} current="post"/><PageIntro eyebrow="Your project" title="Publish" body="Review the video and platform copy, then choose where to publish."/>
  <details className="workspace-details"><summary>Posting-time guidance</summary><p>Direct uploads also use your channel's analytics guidance. A suggested slot is not a queued post; visibility and release time remain your decision.</p><Link className="btn" href={workspace?`/analytics?channel=${workspace.project.channelId}`:"/analytics"}>Check my posting-time evidence →</Link></details>
  <ReviewedTeamBrief projectId={workspace?.project.id} task="publish"/><PublishingDesk officialLinks={workspace?.officialLinks} nativeMode={workspace?.nativeMode} release={release} releaseReady={release?.ready??false} projectId={workspace?.project.id??project} plan={workspace?.plan} master={workspace?.master} sourceId={workspace?.sourceId} videoId={workspace?.videoId} copyId={workspace?.copyId??null} mediaRevision={workspace?.mediaRevision} mediaDestinations={workspace?.mediaDestinations} reviewed={workspace?.reviewed??false} hasVideo={Boolean(workspace?.video)} pinterestCoverPathname={workspace?.pinterestCoverPathname} connections={workspace?.connections??[]} publications={workspace?.publications??[]} schedulerReady={postingReady}/>
  {workspace&&<ScheduledReleaseStatus projectId={workspace.project.id} schedules={workspace.schedules} workerReady={postingReady}/>}
  {workspace&&workspace.publications.some(post=>post.status==="published")&&<details className="surface post-release-tools"><summary>Share your published episode</summary><PostShareKit title={workspace.plan?.selectedTitle??workspace.project.title} posts={workspace.publications}/></details>}
  {workspace&&workspace.publications.some(post=>post.status==="published")&&<details className="surface post-release-tools"><summary>Optional automatic comment replies</summary><AutoReplyControl projectId={workspace.project.id} enabled={policy?.enabled??false} includeAI={policy?.includeAI??false} includeSimpleThanks={policy?.includeSimpleThanks??false} noModelOnly={process.env.CREATOR_AUTOMATION_MODE==="comments_only"} schedulerReady={ready} lastMessage={policy?.message} checks={policy?.checks} confirmedReplies={policy?.confirmedReplies} deliveryCounts={policy?.deliveryCounts}/></details>}
 </main>;
}
