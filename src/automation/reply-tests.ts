import "server-only";
import {and,asc,eq,gte,inArray} from "drizzle-orm";
import {db} from "@/db/client";
import {channels,comments,jobs,projects,publications} from "@/db/schema";
import {connectedPlatformToken,providerJson} from "@/integrations/publish-context";
import {postRemoteReply} from "@/integrations/engagement";
import {claimReply} from "@/integrations/reply-claim";
import {facebookTestReplyConfirmed,replyTestJobSchema,REPLY_TEST_COMMENT,REPLY_TEST_MESSAGE} from "@/domain/reply-test";

export async function processReplyDeliveryTest(){
 const [job]=await db.select().from(jobs).where(and(eq(jobs.type,"auto_reply_test"),inArray(jobs.status,["pending","verifying"]))).orderBy(asc(jobs.updatedAt)).limit(1);
 if(!job?.projectId)return false;
 await processOne(job);
 return true;
}

async function processOne(job:typeof jobs.$inferSelect){
 if(!job.projectId)return;
 const input=replyTestJobSchema.safeParse(job.input);
 const report=async(status:string,message:string,output:Record<string,unknown>=job.output??{})=>{await db.update(jobs).set({status,output:{...output,message},attempts:job.attempts+1,updatedAt:new Date()}).where(eq(jobs.id,job.id));};
 if(!input.success){await report("failed","Invalid test request. No public send attempted.");return;}
 const {platform,userId,postId}=input.data;
 const [owned]=await db.select({channelId:channels.id,postId:publications.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).innerJoin(publications,and(eq(publications.projectId,projects.id),eq(publications.platform,platform),eq(publications.status,"published"),eq(publications.externalPostId,postId))).where(eq(projects.id,job.projectId)).limit(1);
 if(!owned){await report("failed","The owned published post changed or is unavailable. No send attempted.");return;}
 let output:Record<string,unknown>=job.output??{};
 let dispatchStarted=false;
 try{
  const token=await connectedPlatformToken(owned.channelId,platform);
  if(!token)throw new Error("Connection unavailable");
  const host=platform==="facebook"?`https://graph.facebook.com/${process.env.META_GRAPH_VERSION??"v24.0"}`:"https://graph.threads.net/v1.0";
  const identityUrl=new URL(`${host}/me`);identityUrl.searchParams.set("fields",platform==="facebook"?"id,name":"id,username");
  const identity=await providerJson(await fetch(identityUrl,{headers:{Authorization:`Bearer ${token.accessToken}`},cache:"no-store",signal:AbortSignal.timeout(15_000)}));
  if(identity.id!==token.externalAccountId)throw new Error("Connected identity mismatch");
  if(job.status==="pending"){
   const [policy]=await db.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,job.projectId),eq(jobs.type,"auto_reply_policy"),eq(jobs.status,"enabled"))).limit(1);
   if(!policy){await report("cancelled","Background replies were paused; no public test was sent.");return;}
   const day=new Date();day.setUTCHours(0,0,0,0);
   const sent=await db.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,job.projectId),eq(jobs.type,"post_reply"),inArray(jobs.status,["completed","sending","needs_review"]),gte(jobs.createdAt,day)));
   if(sent.length>=20){await report("failed","Daily reply safety cap reached. No public test was sent.");return;}
   const [claim]=await db.update(jobs).set({status:"running",updatedAt:new Date()}).where(and(eq(jobs.id,job.id),eq(jobs.status,"pending"))).returning({id:jobs.id});
   if(!claim)return;
   dispatchStarted=true;
   const parent=await postRemoteReply(platform,postId,token.externalAccountId,token.accessToken,REPLY_TEST_COMMENT,{onContainerCreated:async id=>{output={...output,parentContainerId:id,phase:"parent_container_confirmed"};await db.update(jobs).set({output,updatedAt:new Date()}).where(eq(jobs.id,job.id));}});
   if(typeof parent.id!=="string"||!parent.id)throw new Error("Test comment ID not confirmed");
   output={...output,commentId:parent.id,platform,phase:"comment_confirmed"};
   await db.update(jobs).set({output,updatedAt:new Date()}).where(eq(jobs.id,job.id));
   await db.insert(comments).values({publicationId:owned.postId,externalCommentId:parent.id,authorName:String(identity.username??identity.name??"Creator"),body:REPLY_TEST_COMMENT,postedAt:new Date(),sentiment:"risk",priority:80}).onConflictDoNothing();
   const [comment]=await db.select({id:comments.id}).from(comments).where(and(eq(comments.publicationId,owned.postId),eq(comments.externalCommentId,parent.id))).limit(1);
   if(!comment)throw new Error("Test comment was not saved");
   const [stillEnabled]=await db.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,job.projectId),eq(jobs.type,"auto_reply_policy"),eq(jobs.status,"enabled"))).limit(1);
   if(!stillEnabled){await report("needs_review","Test comment was created, but replies were paused before sending the reply.",output);return;}
   const replyClaim=await claimReply(comment.id,userId,job.projectId);
   if(!replyClaim)throw new Error("Reply already claimed; no repeat send");
   output={...output,replyJobId:replyClaim};
   await db.update(jobs).set({output,updatedAt:new Date()}).where(eq(jobs.id,job.id));
   const reply=await postRemoteReply(platform,parent.id,token.externalAccountId,token.accessToken,REPLY_TEST_MESSAGE,{onContainerCreated:async id=>{output={...output,replyContainerId:id,phase:"reply_container_confirmed"};await db.update(jobs).set({output,updatedAt:new Date()}).where(eq(jobs.id,job.id));}});
   if(typeof reply.id!=="string"||!reply.id)throw new Error("Test reply ID not confirmed");
   output={...output,replyId:reply.id,phase:"verifying"};
   await db.update(jobs).set({status:"verifying",output,updatedAt:new Date()}).where(eq(jobs.id,job.id));
   await db.update(comments).set({replied:true,replyDraft:REPLY_TEST_MESSAGE,syncedAt:new Date()}).where(eq(comments.id,comment.id));
   await db.update(jobs).set({status:"completed",output:{replyId:reply.id,platform,mode:"disclosed_test",confirmedAt:new Date().toISOString()},updatedAt:new Date()}).where(eq(jobs.id,replyClaim));
  }
  if(typeof output.commentId!=="string"||typeof output.replyId!=="string")throw new Error("Verification IDs unavailable");
  const verify=new URL(platform==="facebook"?`${host}/${encodeURIComponent(output.replyId)}`:`${host}/${encodeURIComponent(output.commentId)}/replies`);
  verify.search=new URLSearchParams(platform==="facebook"?{fields:"id,message,from,parent"}:{fields:"id,text,username",limit:"100"}).toString();
  const data=await providerJson(await fetch(verify,{headers:{Authorization:`Bearer ${token.accessToken}`},cache:"no-store",signal:AbortSignal.timeout(20_000)}));
  const found=platform==="facebook"?facebookTestReplyConfirmed(data,output.replyId,output.commentId,token.externalAccountId):(Array.isArray(data.data)?data.data:[]).some((item:Record<string,unknown>)=>item.id===output.replyId&&item.text===REPLY_TEST_MESSAGE&&item.username===identity.username);
  await report(found?"completed":job.attempts>=4?"needs_review":"verifying",found?`${platform}: the background test comment and reply were published and independently read back. This verifies delivery, not AI classification.`:"Reply IDs were confirmed; public read-back is still pending. No public send will be repeated.",output);
 }catch{
  if(typeof output.replyJobId==="string"&&!output.replyId)await db.update(jobs).set({status:"needs_review",updatedAt:new Date()}).where(eq(jobs.id,output.replyJobId));
  await report(output.replyId&&job.attempts<4?"verifying":"needs_review",dispatchStarted||output.commentId?"Test delivery/verification interrupted. Check the published post; no public send will be retried automatically.":"Test connection check failed before sending. Reconnect the account and review this test.",output);
 }
}
