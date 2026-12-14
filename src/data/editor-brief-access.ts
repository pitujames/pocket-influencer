import "server-only";
import {randomUUID} from "node:crypto";
import {and,desc,eq} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,projects} from "@/db/schema";
import {isProjectId} from "@/domain/project-id";
import {editorBriefAccessRecordSchema,editorBriefAccessSaveSchema,editorCanReadBrief,editorEmail,type EditorBriefAccessSave,type SavedEditorBriefAccess} from "@/domain/editor-brief-access";
import {mediaHandoffRecordSchema} from "@/domain/media-handoff";

const KIND="editor_brief_access";
export const editorBriefSharingEnabled=()=>process.env.CREATOR_EDITOR_SHARING_ENABLED==="true";

export async function loadEditorBriefAccessForOwner(userId:string,projectId:string){
  if(!databaseConfigured||!userId||!isProjectId(projectId))return null;
  const [project]=await db.select({id:projects.id,channelId:projects.channelId}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
  if(!project)return null;
  const [latest]=await db.select().from(artifacts).where(and(eq(artifacts.projectId,project.id),eq(artifacts.kind,KIND))).orderBy(desc(artifacts.revision)).limit(1);
  const parsed=editorBriefAccessRecordSchema.safeParse(latest?.payload);
  const valid=parsed.success&&parsed.data.projectId===project.id&&parsed.data.channelId===project.channelId;
  return {enabled:editorBriefSharingEnabled(),saved:latest&&valid?{id:latest.id,grants:parsed.data.grants} satisfies SavedEditorBriefAccess:null,unreadableRecord:!!latest&&!valid};
}

export async function saveEditorBriefAccessForOwner(owner:{id:string;email:string;emailVerified:boolean},input:EditorBriefAccessSave){
  if(!databaseConfigured||!owner.id||!owner.emailVerified)return {ok:false as const,error:"A verified project-owner login is required."};
  const parsed=editorBriefAccessSaveSchema.safeParse(input);
  if(!parsed.success)return {ok:false as const,error:"Review the exact named email and this project's view-only permission."};
  const value=parsed.data;
  if(value.mutation.operation==="grant"&&!editorBriefSharingEnabled())return {ok:false as const,error:"Read-only editor access is not enabled on this deployment. No one was added or invited."};
  return db.transaction(async tx=>{
    const [project]=await tx.select({id:projects.id,channelId:projects.channelId}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,owner.id))).where(eq(projects.id,value.projectId)).for("update");
    if(!project)return {ok:false as const,error:"Project unavailable in your workspace."};
    const [latest]=await tx.select().from(artifacts).where(and(eq(artifacts.projectId,project.id),eq(artifacts.kind,KIND))).orderBy(desc(artifacts.revision)).limit(1);
    const previous=editorBriefAccessRecordSchema.safeParse(latest?.payload);
    if(latest&&(!previous.success||previous.data.projectId!==project.id||previous.data.channelId!==project.channelId))return {ok:false as const,error:"Existing editor-access record needs inspection. It was not replaced."};
    if(previous.success&&previous.data.lastRequestId===value.requestId){
      if(JSON.stringify(previous.data.lastMutation)!==JSON.stringify(value.mutation))return {ok:false as const,error:"This access request changed. Review it again."};
      return {ok:true as const,saved:{id:latest.id,grants:previous.data.grants} satisfies SavedEditorBriefAccess};
    }
    if((latest?.id??null)!==value.expectedAccessId)return {ok:false as const,error:"Editor access changed in another tab. Refresh before changing it."};
    const grants=previous.success?structuredClone(previous.data.grants):[];
    if(value.mutation.operation==="grant"){
      const email=value.mutation.email;
      if(editorEmail.safeParse(owner.email).success&&email===owner.email.trim().toLowerCase())return {ok:false as const,error:"You already own this project. Use the owner preview instead."};
      if(grants.some(grant=>grant.email===email&&grant.revokedAt===null))return {ok:false as const,error:"This email already has this project's view-only brief access."};
      if(grants.filter(grant=>grant.revokedAt===null).length>=10||grants.length>=100)return {ok:false as const,error:"Revoke unused access before adding another editor. The project's access history is preserved."};
      grants.push({id:randomUUID(),email,grantedAt:new Date().toISOString(),revokedAt:null,capability:"handoff:read"});
    }else{
      const grantId=value.mutation.grantId;
      const target=grants.find(grant=>grant.id===grantId&&grant.revokedAt===null);
      if(!target)return {ok:false as const,error:"This active grant is unavailable. Refresh the access list."};
      target.revokedAt=new Date().toISOString();
    }
    const [created]=await tx.insert(artifacts).values({projectId:project.id,kind:KIND,revision:(latest?.revision??0)+1,approved:false,payload:{version:1,projectId:project.id,channelId:project.channelId,grants,lastRequestId:value.requestId,lastMutation:value.mutation}}).returning({id:artifacts.id});
    return {ok:true as const,saved:{id:created.id,grants} satisfies SavedEditorBriefAccess};
  });
}

/** Fresh authorization on every call; never cache a role or select an arbitrary artifact. */
export async function loadEditorHandoffForViewer(viewer:{id:string;email:string;emailVerified:boolean},projectId:unknown){
  if(!databaseConfigured||!viewer.id||!isProjectId(projectId))return null;
  const [project]=await db.select({id:projects.id,title:projects.title,channelId:projects.channelId,ownerId:channels.userId}).from(projects).innerJoin(channels,eq(channels.id,projects.channelId)).where(eq(projects.id,projectId)).limit(1);
  if(!project)return null;
  const ownerPreview=viewer.id===project.ownerId;
  if(!ownerPreview){
    if(!editorBriefSharingEnabled()||viewer.emailVerified!==true)return null;
    const [access]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,project.id),eq(artifacts.kind,KIND))).orderBy(desc(artifacts.revision)).limit(1);
    if(!editorCanReadBrief(access?.payload,{projectId:project.id,channelId:project.channelId},viewer))return null;
  }
  const [record]=await db.select({payload:artifacts.payload}).from(artifacts).where(and(eq(artifacts.projectId,project.id),eq(artifacts.kind,"media_handoff"))).orderBy(desc(artifacts.revision)).limit(1);
  const parsed=mediaHandoffRecordSchema.safeParse(record?.payload);
  if(!parsed.success)return null;
  // Explicit minimal DTO: no owner email, IDs of other artifacts, Channel DNA,
  // script/model context, social connections, provider sessions or credentials.
  return {project:{id:project.id,title:project.title},handoff:parsed.data.handoff,ownerPreview};
}
