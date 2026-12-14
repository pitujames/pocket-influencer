import Link from "next/link";
import {currentUser} from "@/lib/current-user";
import {loadMediaHandoffForOwner} from "@/data/media-handoff";
import {MediaHandoff} from "@/components/MediaHandoff";
import {EditorBriefAccess} from "@/components/EditorBriefAccess";
import {loadEditorBriefAccessForOwner} from "@/data/editor-brief-access";
import {PageIntro} from "@/components/PageIntro";
import "./handoff.css";

export default async function HandoffPage({searchParams}:{searchParams:Promise<{project?:string}>}){
  const {project}=await searchParams;const user=await currentUser();
  const workspace=user?await loadMediaHandoffForOwner(user.id,project):null;
  if(!workspace)return <main className="content"><PageIntro eyebrow="Project media" title="Choose your own project first." body="Media links and briefs are private to the project owner. Sign in and choose a project from your library."/><Link className="btn primary" href={user?"/projects":"/login"}>{user?"Open Project Library":"Sign in"}</Link></main>;
  const access=user?await loadEditorBriefAccessForOwner(user.id,workspace.project.id):null;
  return <main className="content handoff-page"><PageIntro eyebrow="Project media · Private owner workspace" title="Everything for the next edit." body={workspace.project.title} action={<Link className="btn" href={`/edit?project=${workspace.project.id}`}>Back to Edit</Link>}/><nav className="handoff-project-links" aria-label="Project context"><Link href={`/plan?project=${workspace.project.id}`}>Open project plan</Link><Link href="/projects">Project Library</Link><span>Existing project stage stays unchanged</span></nav>{workspace.unreadableRecord?<section className="surface" style={{padding:24}}><h2>Saved handoff needs review</h2><p>The existing record is preserved but could not be read safely. Do not overwrite it; ask support to inspect the record.</p></section>:<MediaHandoff project={workspace.project} saved={workspace.saved} editorAccessEnabled={access?.enabled===true} approvedBrief={workspace.approvedBrief}/>}<div style={{marginTop:24}}>{access&&<EditorBriefAccess projectId={workspace.project.id} {...access}/>}</div></main>;
}
