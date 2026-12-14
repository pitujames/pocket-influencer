import Link from "next/link";
import {CommentsOnlyHub} from "@/components/CommentsOnlyHub";
import {EngageWorkspace} from "@/components/EngageWorkspace";
import {loadCommentsWorkspace} from "@/data/comments-only";
import {loadInsights} from "@/data/insights";
import "./comments.css";
import "../insights.css";
export const maxDuration=120;
export default async function CommentsOnly({searchParams}:{searchParams:Promise<{project?:string;setup?:string}>}){
 const[query,workspace]=await Promise.all([searchParams,loadCommentsWorkspace()]);if(!workspace)return <main className="content comments-page"><h1>Manage your comment replies.</h1><p>Sign in to choose a video from your own account.</p><Link className="btn primary" href="/login">Sign in</Link></main>;
 const selected=workspace.videos.find(v=>v.id===query.project);if(query.project&&!selected)return <main className="content comments-page"><h1>Video unavailable</h1><Link className="btn" href="/comments">Choose one of my videos</Link></main>;
 const inbox=selected&&query.setup!=="1"?await loadInsights(selected.id):null;
 return <main className="content comments-page"><CommentsOnlyHub key={`${query.project??"all"}:${query.setup??"overview"}`} workspace={workspace} currentId={selected?.id} setup={query.setup==="1"} rawComments={inbox?.comments ?? []} isOverview={!selected}/>{inbox&&<section className="comments-inbox"><h2>Comments & delivery</h2><EngageWorkspace key={inbox.project.id} projectId={inbox.project.id} projectTitle={inbox.project.title} comments={inbox.comments.filter(item=>!selected?.settings||selected.settings.platforms.includes(item.platform as import("@/domain/reply-status").ReplyPlatform))} hasPublished syncReport={inbox.commentSync} nativeMode={inbox.nativeMode}/><Link className="comments-results-link" href={`/learn?project=${inbox.project.id}`}>View this video's results →</Link></section>}</main>;
}

