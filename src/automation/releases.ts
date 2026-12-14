import "server-only";
import {and,asc,eq,inArray,lt} from "drizzle-orm";
import {db} from "@/db/client";
import {artifacts,channels,jobs,projects,publications} from "@/db/schema";
import {releaseApprovalSchema,releaseCapabilities,storyDisposition,sanitizeDeliveryError,messagingEligibility,exactLinkRequest} from "@/domain/release";
import {confirmedPostUrl} from "@/domain/post-sharing";
import {publishingBundle} from "@/domain/publishing-source";
import {releaseFingerprint} from "@/integrations/release-context";
import {connectedPlatformToken,providerJson,temporaryMediaUrl} from "@/integrations/publish-context";
import {publishStory} from "@/integrations/story-publish";
import {googleConnection} from "@/integrations/google";
import {YOUTUBE_PENDING_STATES,youtubePubliclyAvailable} from "@/domain/youtube-visibility";

async function transition(job:typeof jobs.$inferSelect,status:string,output:Record<string,unknown>,error:string|null=null){
  const history=Array.isArray(job.output?.history)?job.output.history.slice(-19):[];
  const next={...job.output,...output,history:[...history,{status,at:new Date().toISOString()}]};
  await db.update(jobs).set({status,error,output:next,updatedAt:new Date()}).where(eq(jobs.id,job.id));
  job.output=next;
}

export async function processReleaseDelivery(){
  // A worker killed after sending must never automatically repeat the send.
  await db.update(jobs).set({status:"needs_review",error:"Delivery worker stopped before confirmation. Check the destination before another send.",updatedAt:new Date()}).where(and(inArray(jobs.type,["release_story","requested_link_dm"]),eq(jobs.status,"processing"),lt(jobs.updatedAt,new Date(Date.now()-10*60_000))));
  const [job]=await db.select().from(jobs).where(and(inArray(jobs.type,["release_story","requested_link_dm"]),eq(jobs.status,"queued"))).orderBy(asc(jobs.updatedAt)).limit(1);
  if(!job?.projectId)return;
  const [owned]=await db.select({userId:channels.userId,channelId:channels.id}).from(projects).innerJoin(channels,eq(channels.id,projects.channelId)).where(eq(projects.id,job.projectId));
  if(!owned){await transition(job,"failed",{},"Project unavailable.");return;}
  const found=await db.select().from(artifacts).where(eq(artifacts.projectId,job.projectId));
  const release=found.filter(row=>row.kind==="release_approval").sort((a,b)=>b.revision-a.revision)[0];
  const config=releaseApprovalSchema.shape.destinations.safeParse(release?.payload&&"destinations" in release.payload?release.payload.destinations:null);
  const bundle=publishingBundle(found);
  if(!release?.approved||!bundle?.reviewed||!release.payload||!("fingerprint" in release.payload)||release.payload.fingerprint!==releaseFingerprint(bundle)||release.id!==job.input.releaseId||!config.success){await transition(job,"failed",{},"Release approval changed. Review the current video, copy and Story.");return;}
  const destination=config.data.find(item=>item.platform===job.input.platform);
  if(!destination){await transition(job,"failed",{},"Destination is not approved.");return;}
  const [post]=await db.select().from(publications).where(and(eq(publications.projectId,job.projectId),eq(publications.platform,destination.platform)));
  const url=confirmedPostUrl(destination.platform,post?.externalUrl);
  if(!post||!(post.status==="published"||destination.platform==="youtube"&&YOUTUBE_PENDING_STATES.includes(post.status))||!post.externalPostId||!url){await transition(job,"queued",{phase:"waiting_for_public_post"});return;}
  // Verify legacy records too; a historical badge is not proof of visibility.
  if(destination.platform==="youtube"){
    try{
      const token=await googleConnection(owned.userId);if(!token?.accessToken)throw new Error("Reconnect YouTube to verify public availability.");
      const data=await providerJson(await fetch(`https://www.googleapis.com/youtube/v3/videos?part=status&id=${encodeURIComponent(post.externalPostId)}`,{headers:{Authorization:`Bearer ${token.accessToken}`},signal:AbortSignal.timeout(12_000),cache:"no-store"}));
      const status=(data.items as Array<{status?:{privacyStatus?:string;uploadStatus?:string}}>|undefined)?.[0]?.status;
      if(!youtubePubliclyAvailable(status)){await transition(job,"queued",{phase:"waiting_for_public_post"});return;}
      if(post.status!=="published"){
        await db.update(publications).set({status:"published",publishedAt:new Date(),scheduledFor:null,error:null,updatedAt:new Date()}).where(and(eq(publications.id,post.id),eq(publications.status,post.status)));
        await db.update(projects).set({stage:"engage",nextAction:"Review comments and release delivery",updatedAt:new Date()}).where(eq(projects.id,job.projectId));
      }
    }catch{await transition(job,"manual_action_required",{episodeUrl:url,assetPathname:destination.story.assetPathname},"Verify the video is public before sharing its announcement.");return;}
  }
  if(destination.platform!=="youtube"&&post.status!=="published"){await transition(job,"queued",{phase:"waiting_for_public_post"});return;}
  const claim=await db.transaction(async tx=>{
    await tx.select({id:projects.id}).from(projects).where(eq(projects.id,job.projectId!)).for("update");
    const current=await tx.select().from(artifacts).where(eq(artifacts.projectId,job.projectId!));
    const latest=current.filter(row=>row.kind==="release_approval").sort((a,b)=>b.revision-a.revision)[0];
    const activeBundle=publishingBundle(current);
    if(!latest?.approved||latest.id!==release.id||!activeBundle||!latest.payload||!("fingerprint" in latest.payload)||latest.payload.fingerprint!==releaseFingerprint(activeBundle))return null;
    const [claimed]=await tx.update(jobs).set({status:"processing",attempts:job.attempts+1,updatedAt:new Date()}).where(and(eq(jobs.id,job.id),eq(jobs.status,"queued"))).returning({id:jobs.id});return claimed;
  });
  if(!claim)return;
  let dispatched=false;
  try{
    if(job.type==="release_story"&&(destination.story.mode==="manual"||destination.story.linkSticker||process.env.CREATOR_ENABLE_STORY_PUBLISHING!=="true"||!["instagram","facebook"].includes(destination.platform))){
      await transition(job,"manual_action_required",{episodeUrl:url,assetPathname:destination.story.assetPathname},destination.story.linkSticker?"Add the clickable link sticker in the social app.":"Finish this Story in the social app; automatic delivery is unavailable for this account.");return;
    }
    const connection=destination.platform==="youtube"?null:await connectedPlatformToken(owned.channelId,destination.platform);
    if(job.type==="requested_link_dm"){
      const [policy]=await db.select({status:jobs.status}).from(jobs).where(eq(jobs.idempotencyKey,`release-dm-policy:${release.id}`));
      if(policy?.status!=="enabled"){await transition(job,"manual_action_required",{},"Requested-link delivery is paused.");return;}
      const reason=messagingEligibility({requested:exactLinkRequest(String(job.input.text??"")),receivedAt:Number(job.input.receivedAt),now:Date.now(),ownSender:job.input.senderId===connection?.externalAccountId,permission:Boolean(connection?.scopes.includes("instagram_business_manage_messages")&&process.env.CREATOR_ENABLE_REQUESTED_DMS==="true"),optedIn:destination.requestedLinks});
      if(reason||!connection||job.input.accountId!==connection.externalAccountId){await transition(job,"manual_action_required",{},reason??"Account identity changed.");return;}
      dispatched=true;
      const result=await providerJson(await fetch(`https://graph.instagram.com/${encodeURIComponent(connection.externalAccountId)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${connection.accessToken}`,"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:job.input.senderId},message:{text:`Here is the episode you requested: ${url}`}}),signal:AbortSignal.timeout(20_000)}));
      if(typeof result.message_id!=="string"||!result.message_id)throw new Error("Message ID not confirmed.");
      await transition(job,"confirmed",{messageId:result.message_id,confirmedAt:new Date().toISOString()});return;
    }
    let instagramBusiness=false;
    if(destination.platform==="instagram"&&connection&&process.env.CREATOR_ENABLE_STORY_PUBLISHING==="true"){
      const identity=await providerJson(await fetch("https://graph.instagram.com/me?fields=id,account_type",{headers:{Authorization:`Bearer ${connection.accessToken}`},signal:AbortSignal.timeout(12_000),cache:"no-store"}));
      instagramBusiness=identity.id===connection.externalAccountId&&identity.account_type==="BUSINESS";
    }
    const capabilities=releaseCapabilities(destination.platform,{connected:Boolean(connection),instagramBusiness,storyPublishingEnabled:process.env.CREATOR_ENABLE_STORY_PUBLISHING==="true"});
    if(storyDisposition(destination,capabilities)!=="queued"){
      await transition(job,"manual_action_required",{episodeUrl:url,assetPathname:destination.story.assetPathname},destination.story.linkSticker?"Add the clickable link sticker in the social app.":"Finish this Story in the social app; automatic delivery is unavailable for this account.");return;
    }
    if(!connection||!["instagram","facebook"].includes(destination.platform)||!destination.story.assetPathname?.startsWith(`story/${job.projectId}/`))throw new Error("Approved Story asset or connection unavailable.");
    const imageUrl=await temporaryMediaUrl(destination.story.assetPathname);
    const result=await publishStory({platform:destination.platform as "instagram"|"facebook",accountId:connection.externalAccountId,accessToken:connection.accessToken,imageUrl,onProgress:async receipt=>{
      if(receipt.phase==="publish_requested")dispatched=true;
      await transition(job,"processing",receipt);
    }});
    await transition(job,"confirmed",{postId:result.id,confirmedAt:new Date().toISOString(),episodeUrl:url});
  }catch(error){await transition(job,dispatched?"needs_review":"failed",{},dispatched?"Confirmation interrupted. Check the destination; this delivery will not retry automatically.":sanitizeDeliveryError(error));}
}
