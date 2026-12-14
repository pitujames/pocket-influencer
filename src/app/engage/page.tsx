import {redirect} from "next/navigation";
import {isCommentsOnlyProject} from "@/data/comments-only";
import{CommentThanksControl}from"@/components/CommentThanksControl";
import{loadCommentThanks}from"@/data/comment-thanks";
import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
import {ReviewedTeamBrief} from "@/components/ReviewedTeamBrief";
import { EngageWorkspace } from "@/components/EngageWorkspace";import { PageIntro } from "@/components/PageIntro";import { loadInsights } from "@/data/insights";import "../insights.css";
import {ReplyActivityPanel} from "@/components/ReplyActivityPanel";
import { AutoReplyControl } from "@/components/AutoReplyControl";
import { loadAutoReplyPolicy } from "@/data/auto-replies";
import { replySchedulerAvailable } from "@/automation/status";
import {loadReplyDeliveryTests} from "@/data/reply-tests";
import {ReplyDeliveryTests} from "@/components/ReplyDeliveryTests";
import {loadVideoReplyContext} from "@/data/video-replies";
import {VideoReplyFacts} from "@/components/VideoReplyFacts";
import "../publish/publish.css";
import Link from "next/link";
import {loadPublishedInsightProjects} from "@/data/insights";
import {InsightProjectPicker} from "@/components/InsightProjectPicker";
export const maxDuration=300;
export default async function Engage({searchParams}:{searchParams:Promise<{project?:string}>}){
 const{project}=await searchParams;
 if(project&&await isCommentsOnlyProject(project))redirect(`/comments?project=${project}`);
 const[data,policy,ready,tests,facts,choices,thanks]=await Promise.all([loadInsights(project),loadAutoReplyPolicy(project),replySchedulerAvailable(project),loadReplyDeliveryTests(project),loadVideoReplyContext(project),loadPublishedInsightProjects(),loadCommentThanks(project)]);
 const published=Boolean(data?.posts.some(item=>item.status==="published"));
 return <main className="content"><VideoWorkspaceNav projectId={data?.project.id} current="comments"/><PageIntro eyebrow="Your video" title="Comments" body="Real comments, your voice, and per-video control over automatic replies."/>
  <InsightProjectPicker projects={choices} current={data?.project.id} stage="engage"/>
  <ReviewedTeamBrief projectId={data?.project.id} task="engage"/><EngageWorkspace key={data?.project.id} projectId={data?.project.id} projectTitle={data?.project.title} comments={data?.comments??[]} hasPublished={published} syncReport={data?.commentSync} nativeMode={data?.nativeMode}/>
  {data&&published&&<section className="journey-details"><ReplyActivityPanel activity={policy?.activity}/><AutoReplyControl projectId={data.project.id} enabled={policy?.enabled??false} includeAI={policy?.includeAI??false} includeSimpleThanks={policy?.includeSimpleThanks??false} noModelOnly={process.env.CREATOR_AUTOMATION_MODE==="comments_only"} schedulerReady={ready} lastMessage={policy?.message} checks={policy?.checks} confirmedReplies={policy?.confirmedReplies} deliveryCounts={policy?.deliveryCounts}/><CommentThanksControl projectId={data.project.id} available={ready&&process.env.CREATOR_ENABLE_COMMENT_THANKS==="true"} {...thanks??{}}/><details className="surface"><summary>Video facts & delivery diagnostics</summary><VideoReplyFacts key={`${data.project.id}:${facts?.videoArtifactId??"none"}`} projectId={data.project.id} context={facts}/><ReplyDeliveryTests projectId={data.project.id} tests={tests} enabled={policy?.enabled??false} schedulerReady={ready}/></details></section>}
  {data&&published&&<Link className="btn primary" href={`/learn?project=${data.project.id}`}>See what this episode taught you →</Link>}
 </main>;
}

