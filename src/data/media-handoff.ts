import "server-only";
import {and,desc,eq,inArray} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,projects} from "@/db/schema";
import {isProjectId} from "@/domain/project-id";
import {mediaHandoffRecordSchema,mediaHandoffSaveSchema,type MediaHandoffSave,type SavedMediaHandoff} from "@/domain/media-handoff";
import {approvedEditorBrief} from "@/domain/approved-editor-brief";

const KIND="media_handoff";
export async function loadMediaHandoffForOwner(userId:string,projectId:unknown){
  if(!databaseConfigured||!userId||!isProjectId(projectId))return null;
  const [owned]=await db.select({id:projects.id,title:projects.title,originalIdea:projects.originalIdea,stage:projects.stage}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
  if(!owned)return null;
  const [latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,owned.id),eq(artifacts.kind,KIND))).orderBy(desc(artifacts.revision)).limit(1);
  const parsed=mediaHandoffRecordSchema.safeParse(latest?.payload);
  const sources=await db.select().from(artifacts).where(and(eq(artifacts.projectId,owned.id),inArray(artifacts.kind,["master_plan","direct_upload_brief"])));
  return {project:owned,approvedBrief:approvedEditorBrief(sources),saved:latest&&parsed.success?{id:latest.id,revision:latest.revision,savedAt:latest.createdAt.toISOString(),handoff:parsed.data.handoff} satisfies SavedMediaHandoff:null,unreadableRecord:!!latest&&!parsed.success};
}

export async function saveMediaHandoffForOwner(userId:string,input:MediaHandoffSave){
  if(!databaseConfigured||!userId)return {ok:false as const,error:"Sign in to save your project handoff."};
  const parsed=mediaHandoffSaveSchema.safeParse(input);
  if(!parsed.success)return {ok:false as const,error:parsed.error.issues[0]?.message??"Check the handoff details."};
  const value=parsed.data;
  return db.transaction(async tx=>{
    const [owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,value.projectId)).for("update");
    if(!owned)return {ok:false as const,error:"Project unavailable in your workspace."};
    const [latest]=await tx.select().from(artifacts).where(and(eq(artifacts.projectId,owned.id),eq(artifacts.kind,KIND))).orderBy(desc(artifacts.revision)).limit(1);
    const previous=mediaHandoffRecordSchema.safeParse(latest?.payload);
    if(latest&&!previous.success)return {ok:false as const,error:"The saved handoff needs inspection before it can be changed. The existing record is preserved."};
    if(previous.success&&previous.data.requestId===value.requestId){
      if(JSON.stringify(previous.data.handoff)!==JSON.stringify(value.handoff))return {ok:false as const,error:"This save request changed. Review the details and save again."};
      return {ok:true as const,saved:{id:latest.id,revision:latest.revision,savedAt:latest.createdAt.toISOString(),handoff:previous.data.handoff} satisfies SavedMediaHandoff};
    }
    if((latest?.id??null)!==value.expectedHandoffId)return {ok:false as const,error:"This handoff changed in another tab. Refresh before saving so you do not overwrite newer notes."};
    const [created]=await tx.insert(artifacts).values({projectId:owned.id,kind:KIND,revision:(latest?.revision??0)+1,approved:false,payload:{version:1,requestId:value.requestId,handoff:value.handoff}}).returning();
    return {ok:true as const,saved:{id:created.id,revision:created.revision,savedAt:created.createdAt.toISOString(),handoff:value.handoff} satisfies SavedMediaHandoff};
  });
}
