import {CreatorEditGuide} from "@/components/CreatorEditGuide";
import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
import {ReviewedTeamBrief} from "@/components/ReviewedTeamBrief";
import { FinalVideoUpload } from "@/components/FinalVideoUpload";
import {VideoRenditions} from "@/components/VideoRenditions";
import { CrewWorkspace } from "@/components/CrewWorkspace";
import { PageIntro } from "@/components/PageIntro";
import { loadEditWorkspace } from "@/data/edit";
import "./edit.css";
import Link from "next/link";
import { DirectUploadStart } from "@/components/DirectUploadStart";
import { AudienceStrategy } from "@/components/AudienceStrategy";
import {MediaHandoffEntry} from "@/components/MediaHandoffEntry";
import {currentUser} from "@/lib/current-user";
import {subscriptionMode} from "@/assistant/state";
export const maxDuration=300;
export default async function Edit({searchParams}:{searchParams:Promise<{project?:string;mode?:string}>}){
  const {project,mode}=await searchParams;const [workspace,user]=await Promise.all([loadEditWorkspace(project),currentUser()]);const assistantMode=user?await subscriptionMode(user.id):false;
  const direct=mode==="direct"||workspace?.direct||(!project&&mode!=="team");
  return <main className="content"><VideoWorkspaceNav projectId={workspace?.project.id} current="video"/><PageIntro eyebrow="Your project" title="Edit" body="Upload the finished video, then prepare its publishing copy." action={<Link className="btn" href={project?`/settings/storage?project=${project}`:"/settings/storage"}>Video storage</Link>}/>
    <ReviewedTeamBrief projectId={workspace?.project.id}/>{!project&&<nav className="edit-entry" aria-label="Video workflow"><Link className={`surface ${direct?"active":""}`} href="/edit?mode=direct"><strong>Finished video</strong><span>Go straight to upload</span></Link><Link className={`surface ${!direct?"active":""}`} href={"/edit?mode=team"}><strong>From a plan</strong><span>Continue a planned project</span></Link></nav>}
    {direct&&!workspace?.direct?<DirectUploadStart/>:<>
    {workspace?.videoNeedsReview&&<p className="action-notice" role="status">Your earlier upload is preserved, but it is not linked to this approved plan. Review the cut and upload the version that matches the current story before publishing.</p>}
    {workspace?.creatorPlan&&<CreatorEditGuide projectId={workspace.project.id} plan={workspace.creatorPlan}/>}
    <FinalVideoUpload projectId={workspace?.project.id??project} planApproved={workspace?.planApproved??false} videoAttached={workspace?.videoAttached??false} videoName={workspace?.videoName} mediaLocked={workspace?.mediaLocked}/>
    {workspace?.baseVideoId&&workspace.artifactId&&<VideoRenditions projectId={workspace.project.id} sourceId={workspace.artifactId} baseVideoId={workspace.baseVideoId} revision={workspace.mediaRevision} items={workspace.mediaDestinations} locked={workspace.mediaLocked} unattached={workspace.unattachedRenditions}/>}
    {workspace?.plan&&<details className="workspace-details"><summary>Shoot plan & editing checklist</summary><AudienceStrategy plan={workspace.plan} checklist/><CrewWorkspace projectId={workspace.project.id} artifactId={workspace.artifactId} plan={workspace.plan} view="edit" assistantMode={assistantMode}/></details>}
    </>}
    {workspace?.project&&<details className="workspace-details"><summary>Raw footage & editor handoff</summary><MediaHandoffEntry projectId={workspace.project.id}/></details>}
  </main>;
}
