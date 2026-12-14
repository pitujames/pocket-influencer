import"server-only";
import{and,asc,eq,gte,inArray}from"drizzle-orm";import{db}from"@/db/client";import{channels,jobs,projects,publications}from"@/db/schema";
import{connectedPlatformToken,providerJson}from"@/integrations/publish-context";import{fetchRemoteComments}from"@/integrations/engagement";import{resolveIdentity}from"@/integrations/oauth";
import{COMMENT_THANKS_LIMIT,commentThanksMessage,eligibleCommentThanks}from"@/domain/comment-thanks";
export async function processFirstCommentThanks(channelId:string){
 if(process.env.CREATOR_ENABLE_COMMENT_THANKS!=="true"||process.env.CREATOR_AUTOMATION_PAUSED==="true"||process.env.CREATOR_AUTOMATION_MODE!=="comments_only")return false;
 const[policy]=await db.select({job:jobs,project:projects,userId:channels.userId,channelName:channels.name,dna:channels.dna}).from(jobs).innerJoin(projects,eq(projects.id,jobs.projectId)).innerJoin(channels,eq(channels.id,projects.channelId)).where(and(eq(channels.id,channelId),eq(jobs.type,"comment_thanks_policy"),eq(jobs.status,"enabled"))).orderBy(asc(jobs.updatedAt)).limit(1);if(!policy)return false;
 const approvedText=commentThanksMessage(policy.channelName);
 const report=async(message:string)=>{await db.update(jobs).set({output:{message,checkedAt:new Date().toISOString()},updatedAt:new Date()}).where(eq(jobs.id,policy.job.id));};
 try{
  if(policy.job.input.userId!==policy.userId||policy.job.input.message!==approvedText){await report("Message approval or owner changed. Review required.");return false;}
  const[post]=await db.select().from(publications).where(and(eq(publications.projectId,policy.project.id),eq(publications.platform,"instagram"),eq(publications.status,"published"))).limit(1);if(!post?.externalPostId){await report("A confirmed Instagram post is required.");return false;}
  const reserved=await db.select({createdAt:jobs.createdAt}).from(jobs).where(and(eq(jobs.projectId,policy.project.id),eq(jobs.type,"comment_thanks_dm"),inArray(jobs.status,["sending","confirmed","needs_review"])));if(reserved.length>=COMMENT_THANKS_LIMIT||reserved.filter(row=>row.createdAt.getTime()>Date.now()-24*60*60_000).length>=20){await report("Campaign/day limit reached. No message sent.");return false;}
  const connection=await connectedPlatformToken(channelId,"instagram");if(!connection||!["instagram_business_basic","instagram_business_manage_comments"].every(scope=>connection.scopes.includes(scope))){await report("Instagram private-reply access unavailable. No message sent.");return false;}
  const identity=await resolveIdentity("instagram",{accessToken:connection.accessToken});if(identity.id!==connection.externalAccountId)throw new Error("Account mismatch.");
  const remote=await fetchRemoteComments("instagram",post.externalPostId,connection.accessToken);const now=Date.now(),since=Date.parse(String(policy.job.input.since));
  const candidates=remote.filter(comment=>eligibleCommentThanks(comment,{ownId:identity.id,ownName:identity.name,since,now,language:policy.dna.languages[0]})).sort((a,b)=>a.postedAt!.getTime()-b.postedAt!.getTime()||a.id.localeCompare(b.id));
  for(const comment of candidates){
   const claim=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,policy.project.id)).for("update");
    const[current]=await tx.select().from(jobs).where(eq(jobs.id,policy.job.id)).limit(1);if(current?.status!=="enabled"||current.input.message!==approvedText||current.input.userId!==policy.userId)return null;
    const all=await tx.select({id:jobs.id,createdAt:jobs.createdAt}).from(jobs).where(and(eq(jobs.projectId,policy.project.id),eq(jobs.type,"comment_thanks_dm"),inArray(jobs.status,["sending","confirmed","needs_review"])));
    if(all.length>=COMMENT_THANKS_LIMIT||all.filter(row=>row.createdAt.getTime()>Date.now()-24*60*60_000).length>=20)return null;
    const[job]=await tx.insert(jobs).values({projectId:policy.project.id,type:"comment_thanks_dm",status:"sending",idempotencyKey:`comment-thanks:${policy.project.id}:${comment.authorId}`,input:{userId:policy.userId,channelId,policyId:policy.job.id,accountId:identity.id,recipientId:comment.authorId,commentId:comment.id,message:approvedText},output:{phase:"claimed"}}).onConflictDoNothing().returning({id:jobs.id});return job?.id??null;
   });if(!claim)continue;
   let providerReceipt:Record<string,unknown>={},httpStatus=0;
   try{
    // The comment is the eligibility anchor. Never send to a liker/follower ID.
    const response=await fetch(`https://graph.instagram.com/${encodeURIComponent(identity.id)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${connection.accessToken}`,"Content-Type":"application/json"},body:JSON.stringify({recipient:{comment_id:comment.id},message:{text:approvedText}}),cache:"no-store",signal:AbortSignal.timeout(20_000)});httpStatus=response.status;const result=await providerJson(response);providerReceipt={...(typeof result.message_id==="string"?{messageId:result.message_id}:{}),...(typeof result.recipient_id==="string"?{returnedRecipientId:result.recipient_id}:{})};
    if(typeof result.message_id!=="string"||!result.message_id||typeof result.recipient_id!=="string"||result.recipient_id!==comment.authorId)throw new Error("Message receipt unconfirmed.");
    await db.update(jobs).set({status:"confirmed",output:{messageId:result.message_id,confirmedAt:new Date().toISOString(),phase:"confirmed"},updatedAt:new Date()}).where(eq(jobs.id,claim));await report("One Instagram comment thank-you privately delivered and provider-confirmed.");
   }catch{await db.update(jobs).set({status:"needs_review",output:{...providerReceipt,phase:"needs_review",...(httpStatus?{httpStatus}:{})},error:"Private reply confirmation unavailable. Check Instagram; no automatic resend.",updatedAt:new Date()}).where(eq(jobs.id,claim));if([401,403,429].includes(httpStatus))await db.update(jobs).set({status:"needs_review",updatedAt:new Date()}).where(eq(jobs.id,policy.job.id));await report([401,403,429].includes(httpStatus)?`Instagram returned ${httpStatus}; this campaign is paused for review. No automatic retry.`:"Private reply needs review; no automatic retry.");}
   return true;
  }
  await report("No new eligible commenter, or campaign/day limit reached. No message sent.");return false;
 }catch{await report("Instagram private-reply check unavailable. No new message confirmed.");return false;}
}
