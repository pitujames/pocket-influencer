import "server-only";
import {and,eq} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {channels,jobs,projects,publications} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {isProjectId} from "@/domain/project-id";
import type {ReplyDeliveryTest} from "@/domain/reply-test";

export async function loadReplyDeliveryTests(projectId?:string):Promise<ReplyDeliveryTest[]>{
 if(!databaseConfigured||!isProjectId(projectId))return [];
 const user=await currentUser();if(!user)return [];
 const [owned]=await db.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,projectId)).limit(1);
 if(!owned)return [];
 const [tests,posts]=await Promise.all([
  db.select({input:jobs.input,status:jobs.status,output:jobs.output}).from(jobs).where(and(eq(jobs.projectId,owned.id),eq(jobs.type,"auto_reply_test"))),
  db.select({platform:publications.platform,url:publications.externalUrl,externalId:publications.externalPostId}).from(publications).where(and(eq(publications.projectId,owned.id),eq(publications.status,"published"))),
 ]);
 return (["facebook","threads"] as const).flatMap(platform=>{
  const post=posts.find(item=>item.platform===platform&&item.externalId);if(!post)return [];
  const test=tests.find(item=>item.input.platform===platform);
  return [{platform,status:test?.status??"not_run",message:typeof test?.output?.message==="string"?test.output.message:undefined,postUrl:post.url??undefined}];
 });
}
