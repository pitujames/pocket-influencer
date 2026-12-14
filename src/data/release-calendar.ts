import "server-only";
import {and,asc,desc,eq,inArray} from "drizzle-orm";
import {db} from "@/db/client";
import {channels,jobs,projects,publications} from "@/db/schema";
import {scheduleBinding,SCHEDULE_JOB} from "@/domain/scheduled-release";
import {releaseCalendar} from "@/domain/release-calendar";
/** Existing records only: no token refresh, provider read, job claim or send. */
export async function loadReleaseCalendar(userId:string,channelId:string){
 const[owned]=await db.select({id:channels.id}).from(channels).where(and(eq(channels.id,channelId),eq(channels.userId,userId))).limit(1);if(!owned)return[];
 const queued=await db.select({id:jobs.id,projectId:jobs.projectId,type:jobs.type,status:jobs.status,input:jobs.input,output:jobs.output,createdAt:jobs.createdAt,updatedAt:jobs.updatedAt}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).where(and(eq(projects.channelId,channelId),eq(jobs.type,SCHEDULE_JOB))).orderBy(desc(jobs.createdAt)).limit(60);
 const ids=queued.flatMap(j=>{const b=scheduleBinding.safeParse(j.input);return b.success&&b.data.userId===userId&&b.data.channelId===channelId?[b.data.publicationId]:[];});
 const fields={id:publications.id,projectId:projects.id,title:projects.title,platform:publications.platform,status:publications.status,scheduledFor:publications.scheduledFor,publishedAt:publications.publishedAt,externalPostId:publications.externalPostId,externalUrl:publications.externalUrl,package:publications.package};
 const active=await db.select(fields).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).where(and(eq(projects.channelId,channelId),inArray(publications.status,["scheduled","scheduled_pending","scheduled_processing","scheduled_ready","scheduled_native_pending"]))).orderBy(asc(publications.scheduledFor)).limit(30);
 const historical=ids.length?await db.select(fields).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).where(and(eq(projects.channelId,channelId),inArray(publications.id,ids))):[];
 return releaseCalendar([...new Map([...active,...historical].map(p=>[p.id,p])).values()],queued,{userId,channelId});
}
