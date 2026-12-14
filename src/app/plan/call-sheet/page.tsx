import Link from "next/link";
import {loadPlanWorkspace} from "@/data/plan";
import {callSheet} from "@/domain/call-sheet";
import {ShootSheet} from "@/components/ShootSheet";
import {currentUser} from "@/lib/current-user";
import {db,databaseConfigured} from "@/db/client";
import {channels,projects} from "@/db/schema";
import {and,desc,eq} from "drizzle-orm";

export default async function CallSheetPage({searchParams}:{searchParams:Promise<{project?:string}>}){
  const {project}=await searchParams;
  let targetId=project;
  if(!targetId&&databaseConfigured){
    const user=await currentUser();
    if(user){
      const [latest]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(projects.channelId,channels.id),eq(channels.userId,user.id))).orderBy(desc(projects.updatedAt)).limit(1);
      targetId=latest?.id;
    }
  }
  const workspace=await loadPlanWorkspace(targetId);
  if(!workspace||!workspace.plan&&!workspace.creator)return <main className="content"><h1>Shoot sheet unavailable</h1><p>Choose a saved plan from your own projects.</p><Link className="btn" href="/projects">My projects</Link></main>;
  const creator=workspace.creator&&!workspace.plan?workspace.creator:null;
  return <ShootSheet projectId={workspace.project.id} sheet={callSheet({title:workspace.project.title,approved:creator?creator.approved:workspace.approved,plan:workspace.plan,creator:creator?.payload??null})}/>;
}
