"use server";
import {and,eq,inArray,sql} from "drizzle-orm";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {after} from "next/server";
import {runChannelComments} from "@/automation/runner";
import {db,databaseConfigured} from "@/db/client";
import {channels,projects,publications,jobs,artifacts} from "@/db/schema";
import {currentUser} from "@/lib/current-user";
import {replyPlatforms} from "@/domain/reply-status";
import {commentsSettingsSchema,commentsEndTime,commentsStartTime,readCommentsSettings,replyPolicyActive} from "@/domain/comments-only";
import {fetchNativeReplyPosts,nativeReplyAccountIdentity,type NativeReplyPost} from "@/integrations/native-reply-posts";
import {commentSchedulerStatus} from "@/automation/comment-scheduler";
async function ownedChannel(id:string){const user=await currentUser();if(!user||!databaseConfigured)return null;const[channel]=await db.select().from(channels).where(and(eq(channels.id,id),eq(channels.userId,user.id))).limit(1);return channel?{user,channel}:null;}
async function ownedProject(id:string){const user=await currentUser();if(!user||!databaseConfigured)return null;const[row]=await db.select({project:projects,channel:channels}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,user.id))).where(eq(projects.id,id)).limit(1);return row?{...row,user}:null;}
function refresh(){revalidatePath("/comments");revalidatePath("/engage");revalidatePath("/projects");}
const scanInput=z.object({channelId:z.string().uuid(),platform:z.enum(replyPlatforms),more:z.boolean().default(false),scanVersion:z.string().uuid().optional()});
export async function scanCommentsPostsAction(input:unknown){
 const parsed=scanInput.safeParse(input);if(!parsed.success)return{ok:false as const,error:"Choose your channel and a supported platform."};const owned=await ownedChannel(parsed.data.channelId);if(!owned)return{ok:false as const,error:"Channel unavailable."};
 const key=`comments-post-scan:${owned.channel.id}:${parsed.data.platform}`;const[previous]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);const fresh=previous?.input.userId===owned.user.id&&typeof previous.input.checkedAt==="string"&&Date.parse(previous.input.checkedAt)>Date.now()-15*60000;
 if(parsed.data.more&&(!fresh||previous?.input.version!==parsed.data.scanVersion||typeof previous?.output?.nextCursor!=="string"))return{ok:false as const,error:"This list expired. Load your posts again."};
 if(!parsed.data.more&&fresh&&previous?.output&&Date.parse(String(previous.input.checkedAt))>Date.now()-30000)return{ok:true as const,scanId:previous.id,version:String(previous.input.version),accountName:String(previous.output.accountName),posts:previous.output.posts as NativeReplyPost[],hasMore:typeof previous.output.nextCursor==="string"};
 const oldPosts=parsed.data.more&&Array.isArray(previous?.output?.posts)?previous.output.posts as NativeReplyPost[]:[];if(oldPosts.length>=200)return{ok:false as const,error:"The latest 200 videos are loaded. Choose a post from this list."};
 try{
  const page=await fetchNativeReplyPosts(owned.user.id,owned.channel.id,parsed.data.platform,parsed.data.more?String(previous!.output!.nextCursor):undefined);
  if(parsed.data.more&&page.accountId!==previous?.output?.accountId)return{ok:false as const,error:"The account changed. Reload your posts before choosing a video."};
  const items=[...new Map([...oldPosts,...page.posts].map(item=>[item.id,item])).values()].slice(0,200);const version=randomUUID();const nextCursor=items.length>=200||page.nextCursor===previous?.output?.nextCursor?null:page.nextCursor;
  const[row]=await db.insert(jobs).values({type:"comments_post_scan",status:"completed",idempotencyKey:key,input:{userId:owned.user.id,channelId:owned.channel.id,platform:parsed.data.platform,checkedAt:new Date().toISOString(),version},output:{accountId:page.accountId,accountName:page.accountName,posts:items,nextCursor}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"completed",input:{userId:owned.user.id,channelId:owned.channel.id,platform:parsed.data.platform,checkedAt:new Date().toISOString(),version},output:{accountId:page.accountId,accountName:page.accountName,posts:items,nextCursor},updatedAt:new Date()}}).returning({id:jobs.id});
  return{ok:true as const,scanId:row.id,version,accountName:page.accountName,posts:items,hasMore:Boolean(nextCursor)};
 }catch{return{ok:false as const,error:`Could not read your ${parsed.data.platform} videos. Check that the correct account/Page is connected with post-read permission. No post or reply was sent.`};}
}
export async function linkCommentsPostAction(input:unknown){
 const parsed=z.object({channelId:z.string().uuid(),scanId:z.string().uuid(),scanVersion:z.string().uuid(),postId:z.string().min(1).max(140)}).safeParse(input);if(!parsed.success)return{ok:false as const,error:"Select a video from your loaded account list."};const owned=await ownedChannel(parsed.data.channelId);if(!owned)return{ok:false as const,error:"Channel unavailable."};
 const[cachedScan]=await db.select().from(jobs).where(eq(jobs.id,parsed.data.scanId)).limit(1);
 if(!cachedScan||cachedScan.type!=="comments_post_scan"||cachedScan.input.channelId!==owned.channel.id||cachedScan.input.userId!==owned.user.id||cachedScan.input.version!==parsed.data.scanVersion)return{ok:false as const,error:"This video list is unavailable. Load your own posts again."};
 if(!Number.isFinite(Date.parse(String(cachedScan.input.checkedAt)))||Date.parse(String(cachedScan.input.checkedAt))<=Date.now()-15*60000||!Array.isArray(cachedScan.output?.posts)||!cachedScan.output.posts.some((item:any)=>item?.id===parsed.data.postId))return{ok:false as const,error:"This video list expired or the post was not returned by your account. Load your posts again."};
 const cachedPlatform=replyPlatforms.find(p=>p===cachedScan.input.platform);if(!cachedPlatform)return{ok:false as const,error:"Invalid platform list."};
 try{if(await nativeReplyAccountIdentity(owned.user.id,owned.channel.id,cachedPlatform)!==cachedScan.output?.accountId)return{ok:false as const,error:"The connected account changed. Load its posts again."};}catch{return{ok:false as const,error:"The account identity could not be verified. Reconnect it before linking this video."};}
 return db.transaction(async tx=>{
  const[locked]=await tx.select({id:channels.id}).from(channels).where(and(eq(channels.id,owned.channel.id),eq(channels.userId,owned.user.id))).for("update");if(!locked)return{ok:false as const,error:"Channel unavailable."};
  const[scan]=await tx.select().from(jobs).where(eq(jobs.id,parsed.data.scanId)).limit(1);if(!scan||scan.type!=="comments_post_scan"||scan.input.channelId!==owned.channel.id||scan.input.userId!==owned.user.id||scan.input.version!==parsed.data.scanVersion||(!Number.isFinite(Date.parse(String(scan.input.checkedAt)))||Date.parse(String(scan.input.checkedAt))<=Date.now()-15*60000))return{ok:false as const,error:"This video list expired. Load your account's posts again."};
  const post=(Array.isArray(scan.output?.posts)?scan.output.posts as NativeReplyPost[]:[]).find(item=>item.id===parsed.data.postId);if(!post||!replyPlatforms.includes(post.platform))return{ok:false as const,error:"Choose a video returned by your own connected account."};
  const[existing]=await tx.select({id:projects.id,title:projects.title,publicationId:publications.id,publicationStatus:publications.status}).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).where(and(eq(projects.channelId,owned.channel.id),eq(publications.platform,post.platform),eq(publications.externalPostId,post.id))).limit(1);
  if(existing){
   if(existing.publicationStatus!=="published"){await tx.update(publications).set({status:"published",externalUrl:post.url,error:null,publishedAt:new Date(post.publishedAt),updatedAt:new Date()}).where(eq(publications.id,existing.publicationId));await tx.insert(jobs).values({projectId:existing.id,type:"native_publication_confirmation",status:"confirmed",idempotencyKey:`native-confirmation:${existing.publicationId}`,input:{publicationId:existing.publicationId,previousStatus:existing.publicationStatus},output:{postId:post.id,url:post.url,checkedAt:scan.input.checkedAt}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"confirmed",output:{postId:post.id,url:post.url,checkedAt:scan.input.checkedAt},updatedAt:new Date()}});refresh();}
   return{ok:true as const,projectId:existing.id,title:existing.title,reused:true,platform:post.platform};
  }
  const sourceId=randomUUID();const[project]=await tx.insert(projects).values({channelId:owned.channel.id,title:post.title,originalIdea:post.caption||post.title,stage:"engage",nextAction:"Choose comment reply rules"}).returning({id:projects.id});
  await tx.insert(artifacts).values({id:sourceId,projectId:project.id,kind:"engagement_only",revision:1,payload:{platform:post.platform,externalPostId:post.id,externalUrl:post.url,accountId:scan.output?.accountId,accountName:scan.output?.accountName,verifiedAt:scan.input.checkedAt},approved:false});
  await tx.insert(publications).values({projectId:project.id,platform:post.platform,status:"published",externalPostId:post.id,externalUrl:post.url,publishedAt:new Date(post.publishedAt),package:{platform:post.platform,title:post.title,hook:"",caption:post.caption,keywords:[],hashtags:[],cta:"",sourceArtifactId:sourceId}});
  refresh();return{ok:true as const,projectId:project.id,title:post.title,reused:false,platform:post.platform};
 });
}
export async function saveCommentsSetupAction(input:unknown){
 const parsed=z.object({projectId:z.string().uuid(),settings:commentsSettingsSchema,approved:z.boolean()}).safeParse(input);if(!parsed.success)return{ok:false as const,error:parsed.error.issues[0]?.message??"Check your reply settings."};const owned=await ownedProject(parsed.data.projectId);if(!owned)return{ok:false as const,error:"Video unavailable."};const config=parsed.data.settings;const automatic=config.replyType!=="drafts";
 if(automatic&&!parsed.data.approved)return{ok:false as const,error:"Review and approve these exact public reply rules first."};if(automatic&&!(await commentSchedulerStatus(owned.channel.id)).ready)return{ok:false as const,error:"Background checks are unavailable. Your setup can be reviewed, but automatic replies cannot start yet."};
 const posts=await db.select({platform:publications.platform}).from(publications).where(and(eq(publications.projectId,owned.project.id),eq(publications.status,"published")));if(config.platforms.some(platform=>!posts.some(post=>post.platform===platform)))return{ok:false as const,error:"Choose only platforms where this video is confirmed published."};
 const result=await db.transaction(async tx=>{
  await tx.select({id:projects.id}).from(projects).where(eq(projects.id,owned.project.id)).for("update");const[sending]=await tx.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,owned.project.id),eq(jobs.type,"post_reply"),eq(jobs.status,"sending"))).limit(1);if(sending)return{ok:false as const,error:"A reply is being confirmed. Check its result before changing the rules."};
  const key=`auto-replies:${owned.project.id}`;const[previous]=await tx.select().from(jobs).where(eq(jobs.idempotencyKey,key)).limit(1);const now=new Date(),expiresAt=commentsEndTime(config,now);const enabledAt=commentsStartTime(config,now).toISOString();
  const policy={userId:owned.user.id,deliveryScope:"comments_v1",enabledAt,includeExisting:config.includeExisting,includeAI:false,includeSimpleThanks:automatic&&["thanks","both"].includes(config.replyType),commentSettings:config,expiresAt,rulesVersion:randomUUID()};
  await tx.insert(jobs).values({projectId:owned.project.id,type:"auto_reply_policy",status:automatic?"enabled":"disabled",idempotencyKey:key,input:policy,output:{message:"Settings saved. Waiting for the next background check."}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:automatic?"enabled":"disabled",input:policy,updatedAt:now}});
  return{ok:true as const,automatic,expiresAt,settings:config};
 });if(result.ok&&automatic)after(async()=>{try{await runChannelComments(owned.channel.id,{projectId:owned.project.id,maxMs:100_000,checks:1});}catch{/* Saved settings remain visible; the normal scheduler can retry safely. */}});refresh();return result;
}
export async function pauseCommentsSetupAction(projectId:unknown){const parsed=z.string().uuid().safeParse(projectId);if(!parsed.success)return{ok:false as const,error:"Choose a video."};const owned=await ownedProject(parsed.data);if(!owned)return{ok:false as const,error:"Video unavailable."};await db.update(jobs).set({status:"disabled",updatedAt:new Date()}).where(eq(jobs.idempotencyKey,`auto-replies:${owned.project.id}`));refresh();return{ok:true as const};}





export async function checkCommentsNowAction(projectId:unknown){
 const parsed=z.string().uuid().safeParse(projectId);if(!parsed.success)return{ok:false as const,error:"Choose a video."};const owned=await ownedProject(parsed.data);if(!owned)return{ok:false as const,error:"Video unavailable."};
 const[policy]=await db.select().from(jobs).where(eq(jobs.idempotencyKey,`auto-replies:${owned.project.id}`)).limit(1);
 if(policy?.status!=="enabled"||policy.input.deliveryScope!=="comments_v1"||!replyPolicyActive(policy.input))return{ok:false as const,error:"Turn on this video's approved reply rules first."};
 if(!(await commentSchedulerStatus(owned.channel.id)).ready)return{ok:false as const,error:"Background access is unavailable. Check its connection first."};
 try{const completed=await runChannelComments(owned.channel.id,{projectId:owned.project.id,maxMs:100_000,checks:1});refresh();return completed?{ok:true as const,message:"Check completed. See confirmed replies and review items below."}:{ok:false as const,error:"Another check is already running or checks are paused. No second worker was started."};}catch{return{ok:false as const,error:"Check completion was interrupted. Refresh to inspect delivery before another attempt."};}
}
export async function includeOlderCommentsAction(input:unknown){
 const parsed=z.object({channelId:z.string().uuid(),approved:z.literal(true)}).safeParse(input);if(!parsed.success)return{ok:false as const,error:"Approve the older-comment catch-up first."};const owned=await ownedChannel(parsed.data.channelId);if(!owned)return{ok:false as const,error:"Channel unavailable."};if(!(await commentSchedulerStatus(owned.channel.id)).ready)return{ok:false as const,error:"Background access is unavailable."};
 const rows=await db.select({job:jobs,projectId:projects.id}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).where(and(eq(projects.channelId,owned.channel.id),eq(jobs.type,"auto_reply_policy"),eq(jobs.status,"enabled"),sql`${jobs.input}->>'deliveryScope'='comments_v1'`));let changed=0,skipped=0,unchanged=0;
 for(const row of rows){await db.transaction(async tx=>{await tx.select({id:projects.id}).from(projects).where(eq(projects.id,row.projectId)).for("update");const[current]=await tx.select().from(jobs).where(eq(jobs.id,row.job.id)).limit(1);const[sending]=await tx.select({id:jobs.id}).from(jobs).where(and(eq(jobs.projectId,row.projectId),eq(jobs.type,"post_reply"),eq(jobs.status,"sending"))).limit(1);if(!current||current.status!=="enabled"||current.input.deliveryScope!=="comments_v1"||!replyPolicyActive(current.input)||sending){skipped++;return;}const settings=readCommentsSettings(current.input);if(current.input.commentSettings&&!settings){skipped++;return;}if(current.input.includeExisting===true&&current.input.enabledAt===new Date(0).toISOString()&&(!settings||settings.existingWindow==="all")){unchanged++;return;}const version=randomUUID();const next={...current.input,includeExisting:true,enabledAt:new Date(0).toISOString(),includeAI:false,rulesVersion:version,historyApprovedAt:new Date().toISOString(),...(settings?{commentSettings:{...settings,includeExisting:true,existingWindow:"all"}}:{})};await tx.update(jobs).set({input:next,updatedAt:new Date()}).where(eq(jobs.id,current.id));await tx.insert(jobs).values({projectId:row.projectId,type:"comment_history_approval",status:"completed",idempotencyKey:`comment-history:${current.id}:${version}`,input:{userId:owned.user.id,policyId:current.id,rulesVersion:version,includeExisting:"all_available"}});changed++;});}
 if(changed)after(async()=>{try{await runChannelComments(owned.channel.id,{maxMs:90_000,checks:4});}catch{}});refresh();return{ok:true as const,changed,skipped,unchanged,message:`Older unanswered comments included on ${changed} enabled video(s); ${unchanged} already included. ${skipped?`${skipped} busy/ended setup(s) left unchanged.`:""} Paused videos stay paused; normal reply rules and daily limits apply.`};
}
