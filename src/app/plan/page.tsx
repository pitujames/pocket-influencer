import Link from "next/link";
import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
import {CreatorPlanWorkspace} from "@/components/CreatorPlanWorkspace";
import {ReviewedTeamBrief} from "@/components/ReviewedTeamBrief";
import { PageIntro } from "@/components/PageIntro";import { PlanWorkspace } from "@/components/PlanWorkspace";import { loadPlanWorkspace } from "@/data/plan";import "./plan.css";
import "./package-previews.css";
import {currentUser} from "@/lib/current-user";
import {subscriptionMode} from "@/assistant/state";
export const maxDuration = 300;
export default async function Plan({searchParams}:{searchParams:Promise<{project?:string}>}){const{project}=await searchParams;const [workspace,user]=await Promise.all([loadPlanWorkspace(project),currentUser()]);const assistantMode=user?await subscriptionMode(user.id):false;return <main className="content"><VideoWorkspaceNav projectId={workspace?.project.id} current="create"/><PageIntro eyebrow="Create" title="Your story, ready to make." body="Review the opening, story and shot list. Approve the plan when it feels right, then take it into your edit."/>{workspace&&(workspace.plan||workspace.creator)&&<p><Link className="btn" href={`/plan/call-sheet?project=${workspace.project.id}`}>Saved shoot sheet · Copy / PDF →</Link></p>}{workspace?.creator&&!workspace.plan?<CreatorPlanWorkspace key={workspace.creator.id} projectId={workspace.project.id} plan={workspace.creator}/>:<><ReviewedTeamBrief projectId={workspace?.project.id}/><PlanWorkspace artifactId={workspace?.artifactId} projectId={workspace?.project.id} title={workspace?.project.title} plan={workspace?.plan} approved={workspace?.approved} assistantMode={assistantMode}/></>}</main>}
