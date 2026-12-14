import {VideoWorkspaceNav} from "@/components/VideoWorkspaceNav";
import {ReviewedTeamBrief} from "@/components/ReviewedTeamBrief";
import { LearnWorkspace } from "@/components/LearnWorkspace";import { PageIntro } from "@/components/PageIntro";import { loadInsights } from "@/data/insights";import "../insights.css";import "./learning-review.css";
import Link from "next/link";
import {loadPublishedInsightProjects} from "@/data/insights";
import {InsightProjectPicker} from "@/components/InsightProjectPicker";
import {youtubeAnalyticsSetupInfo} from "@/domain/youtube-analytics-setup";
export const maxDuration=300;
export default async function Learn({searchParams}:{searchParams:Promise<{project?:string}>}){
 const{project}=await searchParams;const[data,choices]=await Promise.all([loadInsights(project),loadPublishedInsightProjects()]);const published=Boolean(data?.posts.some(item=>item.status==="published"));
 return <main className="content"><VideoWorkspaceNav projectId={data?.project.id} current="results"/><PageIntro eyebrow="Your project" title="Learn" body="Review the results and take one useful lesson into your next video." action={<Link className="btn" href="/analytics">Channel analytics →</Link>}/><InsightProjectPicker projects={choices} current={data?.project.id} stage="learn"/><ReviewedTeamBrief projectId={data?.project.id} task="learn"/><LearnWorkspace key={data?.project.id} projectId={data?.project.id} projectTitle={data?.project.title} snapshots={data?.snapshots??[]} hasPublished={published} learning={data?.learning} syncReport={data?.analyticsSync} nativeMode={data?.nativeMode} analyticsSetup={published?youtubeAnalyticsSetupInfo(process.env.GOOGLE_CLIENT_ID):undefined}/>{published&&<section className="surface journey-details"><h2>Take one lesson into your next video.</h2><p>Review the evidence above, then start a fresh idea. Saved lessons can inform the next plan; Channel DNA changes still need your approval.</p><Link className="btn primary" href="/ideas">Find the next idea →</Link></section>}</main>;
}
