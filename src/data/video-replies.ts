import "server-only";
import {and,desc,eq} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {artifacts,channels,jobs,projects} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {isProjectId} from "@/domain/project-id";
import {publishingBundle} from "@/domain/publishing-source";
import {contextMatchesVideo,videoReplyContextSchema} from "@/domain/video-replies";

export async function readVideoReplyContext(projectId:string,userId:string){
 if(!databaseConfigured||!isProjectId(projectId))return null;
 const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).limit(1);
 if(!owned)return null;
 const [saved]=await db.select({input:jobs.input}).from(jobs).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"video_reply_context"),eq(jobs.status,"enabled"),eq(jobs.idempotencyKey,`reply-context:${owned.id}`))).limit(1);
 const context=videoReplyContextSchema.safeParse(saved?.input);if(!context.success)return null;
 const bundle=publishingBundle(await db.select().from(artifacts).where(eq(artifacts.projectId,owned.id)).orderBy(desc(artifacts.revision)));
 return bundle?.reviewed&&contextMatchesVideo(context.data,bundle.source.id,bundle.video?.id)?context.data:null;
}

export async function loadVideoReplyContext(projectId?:string){
 if(!isProjectId(projectId))return null;
 const user=await currentUser();return user?readVideoReplyContext(projectId,user.id):null;
}
