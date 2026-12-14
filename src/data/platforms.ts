import "server-only";
import { eq } from "drizzle-orm";
import { db,databaseConfigured } from "@/db/client";
import { channels,platformConnections } from "@/db/schema";
import { PLATFORMS,PLATFORM_LABEL,type Platform } from "@/domain/platforms";
import { providerConfig,providerReady,type OAuthPlatform } from "@/integrations/oauth";
import { googleConnection } from "@/integrations/google";
import { decryptSecret } from "@/lib/crypto";
import { currentUser } from "@/lib/current-user";
import { parseGoogleScopes } from "@/domain/google-scopes";

const ownerSetup:Record<Platform,{env:string[];callback:string}>={
  youtube:{env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],callback:"/api/auth/callback/google"},
  instagram:{env:["INSTAGRAM_APP_ID","INSTAGRAM_APP_SECRET"],callback:"/api/connect/instagram/callback"},
  facebook:{env:["FACEBOOK_APP_ID","FACEBOOK_APP_SECRET"],callback:"/api/connect/facebook/callback"},
  threads:{env:["THREADS_APP_ID","THREADS_APP_SECRET"],callback:"/api/connect/threads/callback"},
  pinterest:{env:["PINTEREST_APP_ID","PINTEREST_APP_SECRET"],callback:"/api/connect/pinterest/callback"},
  snapchat:{env:["SNAPCHAT_CLIENT_ID","SNAPCHAT_CLIENT_SECRET"],callback:"/api/connect/snapchat/callback"},
  x:{env:["X_CLIENT_ID","X_CLIENT_SECRET"],callback:"/api/connect/x/callback"},
};
export type ChannelHealthView={status:"available"|"collecting"|"unavailable";label:string;summary:string;metrics:{label:string;value:string}[];accountName?:string;accountId?:string;accountUrl?:string;schedule?:{count:number;nextAt?:string};guidance?:{tone:"start"|"work"|"maintain";title:string;body:string;href:string;label:string};observedAt?:string};
export type PlatformConnectionView={platform:Platform;label:string;status:"connected"|"needs_attention"|"not_connected";configured:boolean;accountName?:string;accountId?:string;note:string;scopes:string[];capabilities:string[];channelHealth:ChannelHealthView;verifiedAt?:string;tokenExpiresAt?:string;env:string[];callback:string};

function connectionToken(value:string|null){
  if(!value)return null;
  try{return JSON.parse(decryptSecret(value)) as {expiresAt?:string;metadata?:Record<string,unknown>}}catch{return null}
}

function capabilities(platform:Platform,scopes:string[]){
  const has=(value:string)=>scopes.some(scope=>scope.includes(value));
  const googleHas=(value:string)=>scopes.includes(`https://www.googleapis.com/auth/${value}`);
  switch(platform){
    case "youtube":return [["Research",googleHas("youtube.readonly")||googleHas("youtube")],["Publish",googleHas("youtube.upload")],["Comments & replies",googleHas("youtube.force-ssl")],["Analytics",googleHas("yt-analytics.readonly")]] as const;
    case "instagram":return [["Account",has("basic")],["Research",has("basic")],["Publish",has("content_publish")],["Comments",has("manage_comments")],["Insights",has("manage_insights")],["Messages",has("manage_messages")]] as const;
    case "facebook":return [["Pages",has("pages_show_list")],["Research",has("pages_read")],["Publish",has("pages_manage_posts")],["Engagement",has("pages_manage_engagement")],["Insights",has("read_insights")]] as const;
    case "threads":return [["Research",has("keyword_search")||has("profile_discovery")],["Publish",has("content_publish")],["Replies",has("manage_replies")||has("read_replies")],["Mentions",has("manage_mentions")],["Insights",has("manage_insights")]] as const;
    case "pinterest":return [["Research",has("pins:read")],["Publish",has("pins:write")],["Boards",has("boards")]] as const;
    case "snapchat":return [["Public profile",has("snapchat-profile-api")]] as const;
    case "x":return [["Research",has("tweet.read")],["Profile",has("users.read")]] as const;
  }
}

const compactNumber=new Intl.NumberFormat("en-IN",{notation:"compact",maximumFractionDigits:1});
const wholeNumber=new Intl.NumberFormat("en-IN",{maximumFractionDigits:0});
function numberValue(value?:string){const parsed=Number(value);return Number.isFinite(parsed)?parsed:0}
function pendingHealth(status:PlatformConnectionView["status"]):ChannelHealthView{
  return status==="connected"
    ?{status:"collecting",label:"Learning your rhythm",summary:"We connected the channel, but need a little more recent activity before judging momentum.",metrics:[]}
    :{status:"unavailable",label:"Connect for personal advice",summary:"Connect this channel when you want ideas and recommendations shaped by its real activity.",metrics:[]};
}

async function youtubeChannelHealth(accessToken?:string):Promise<ChannelHealthView>{
  if(!accessToken)return pendingHealth("needs_attention");
  try{
    const channelUrl=new URL("https://www.googleapis.com/youtube/v3/channels");
    channelUrl.search=new URLSearchParams({part:"snippet,statistics,contentDetails",mine:"true"}).toString();
    const channelResponse=await fetch(channelUrl,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(9000)});
    if(!channelResponse.ok)return pendingHealth("connected");
    const channelData=await channelResponse.json() as {items?:Array<{id?:string;snippet?:{title?:string};statistics?:{subscriberCount?:string;viewCount?:string;videoCount?:string;hiddenSubscriberCount?:boolean};contentDetails?:{relatedPlaylists?:{uploads?:string}}}>};
    const channel=channelData.items?.[0],stats=channel?.statistics,uploads=channel?.contentDetails?.relatedPlaylists?.uploads;
    if(!channel||!stats)return pendingHealth("connected");

    let recent:Array<{id:string;publishedAt:string}>=[];
    if(uploads){
      const playlistUrl=new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      playlistUrl.search=new URLSearchParams({part:"snippet,contentDetails",playlistId:uploads,maxResults:"10"}).toString();
      const playlistResponse=await fetch(playlistUrl,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(9000)});
      if(playlistResponse.ok){
        const playlistData=await playlistResponse.json() as {items?:Array<{snippet?:{publishedAt?:string};contentDetails?:{videoId?:string;videoPublishedAt?:string}}>} ;
        recent=(playlistData.items??[]).flatMap(item=>{const id=item.contentDetails?.videoId,publishedAt=item.contentDetails?.videoPublishedAt??item.snippet?.publishedAt;return id&&publishedAt?[{id,publishedAt}]:[]});
      }
    }

    let recentViews=0,recentEngagements=0,measuredVideos=0;
    let scheduled:Array<{publishAt:string;title?:string}>=[];
    if(recent.length){
      const videosUrl=new URL("https://www.googleapis.com/youtube/v3/videos");
      videosUrl.search=new URLSearchParams({part:"statistics,status,snippet",id:recent.map(item=>item.id).join(",")}).toString();
      const videosResponse=await fetch(videosUrl,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(9000)});
      if(videosResponse.ok){
        const videosData=await videosResponse.json() as {items?:Array<{statistics?:{viewCount?:string;likeCount?:string;commentCount?:string};status?:{publishAt?:string};snippet?:{title?:string}}>} ;
        scheduled=(videosData.items??[]).flatMap(video=>video.status?.publishAt&&Date.parse(video.status.publishAt)>Date.now()?[{publishAt:video.status.publishAt,title:video.snippet?.title}]:[]).sort((a,b)=>Date.parse(a.publishAt)-Date.parse(b.publishAt));
        for(const video of videosData.items??[]){if(video.status?.publishAt&&Date.parse(video.status.publishAt)>Date.now())continue;const views=numberValue(video.statistics?.viewCount);recentViews+=views;recentEngagements+=numberValue(video.statistics?.likeCount)+numberValue(video.statistics?.commentCount);measuredVideos+=1}
      }
    }

    const lastPublished=recent.find(item=>Date.parse(item.publishedAt)<=Date.now());
    const lastUpload=lastPublished?.publishedAt?new Date(lastPublished.publishedAt):null;
    const daysSince=lastUpload?Math.max(0,Math.floor((Date.now()-lastUpload.getTime())/86_400_000)):null;
    const publishedVideos=numberValue(stats.videoCount);
    const label=publishedVideos===0?"No public uploads found":daysSince===null?"Publishing history unavailable":daysSince<=7?"Active":daysSince<=21?"Steady":daysSince<=45?"Needs consistency":"Inactive recently";
    const averageViews=measuredVideos?recentViews/measuredVideos:0;
    const engagementRate=recentViews?(recentEngagements/recentViews)*100:0;
    const metrics=[
      ...(!stats.hiddenSubscriberCount?[{label:"Subscribers",value:compactNumber.format(numberValue(stats.subscriberCount))}]:[]),
      {label:"Lifetime views",value:compactNumber.format(numberValue(stats.viewCount))},
      {label:"Published videos",value:wholeNumber.format(publishedVideos)},
      {label:"Last upload",value:daysSince===null?"No upload":daysSince===0?"Today":`${daysSince}d ago`},
      ...(measuredVideos?[{label:`Avg views · last ${measuredVideos}`,value:compactNumber.format(averageViews)},{label:"Recent engagement",value:`${engagementRate.toFixed(1)}%`}]:[]),
    ];
    const guidance:NonNullable<ChannelHealthView["guidance"]>=publishedVideos===0
      ?{tone:"start",title:"Your channel is ready—publish the first proof",body:"Do not wait for a perfect launch. Pick one strong Radar idea, turn it into a simple phone-first video and set a publish target within the next 7 days.",href:"/ideas",label:"Find the first idea"}
      :publishedVideos===1
        ?{tone:"work",title:"One upload is a start, not a system",body:"Publish the second video while the first lesson is fresh. Reuse the winning hook or fix the weakest moment, then schedule it within 7 days.",href:"/ideas",label:"Plan video two"}
        :daysSince!==null&&daysSince>45
          ?{tone:"work",title:"Restart the publishing rhythm",body:"Choose one repeatable format from your DNA and schedule the next upload within 72 hours. Consistency comes before complexity.",href:"/ideas",label:"Choose a comeback idea"}
          :daysSince!==null&&daysSince>21
            ?{tone:"work",title:"Work on consistency next",body:"The channel has content, but the gap is widening. Put one achievable upload on the calendar for the next 7 days.",href:"/ideas",label:"Fill the content gap"}
            :{tone:"maintain",title:"Good rhythm—protect the momentum",body:"Keep the current cadence, prepare the next idea before publishing day and compare every new snapshot instead of changing direction too early.",href:"/ideas",label:"Queue the next idea"};
    return{status:"available",label,summary:`We scanned ${recent.length?`your latest ${recent.length} upload${recent.length===1?"":"s"}`:"your channel totals"}. We will call a trend only after enough real history builds up.`,metrics,accountName:channel.snippet?.title,accountId:channel.id,accountUrl:channel.id?`https://www.youtube.com/channel/${channel.id}`:undefined,schedule:{count:scheduled.length,nextAt:scheduled[0]?.publishAt},guidance,observedAt:new Date().toISOString()};
  }catch{return pendingHealth("connected")}
}
export async function loadPlatformConnections({withHealth=true}:{withHealth?:boolean}={}):Promise<PlatformConnectionView[]>{
  const base=PLATFORMS.map(platform=>({platform,label:PLATFORM_LABEL[platform],status:"not_connected" as const,configured:platform==="youtube"?Boolean(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET):providerReady(platform as OAuthPlatform),note:"Developer credentials required",scopes:[],capabilities:[],channelHealth:pendingHealth("not_connected"),...ownerSetup[platform]}));
  if(!databaseConfigured)return base;const user=await currentUser();if(!user)return base;
  const[channel]=await db.select({id:channels.id}).from(channels).where(eq(channels.userId,user.id)).limit(1);
  const[google,connections]=await Promise.all([
    googleConnection(user.id),
    channel?db.select().from(platformConnections).where(eq(platformConnections.channelId,channel.id)):Promise.resolve([]),
  ]);
  const youtubeHealth=withHealth?await youtubeChannelHealth(google?.accessToken):pendingHealth("connected");
  const map=new Map(connections.map(item=>[item.platform,item]));
  return base.map(item=>{
    if(item.platform==="youtube"){
      const scopes=parseGoogleScopes(google?.scope),has=(value:string)=>scopes.includes(`https://www.googleapis.com/auth/${value}`),research=has("youtube.readonly")||has("youtube"),upload=has("youtube.upload"),replies=has("youtube.force-ssl"),allowed=Boolean(google?.accessToken&&research&&upload&&replies);return{...item,status:allowed?"connected" as const:"needs_attention" as const,accountName:allowed?(youtubeHealth.accountName??user.email??user.name??"Google account"):undefined,accountId:allowed?youtubeHealth.accountId:undefined,note:allowed?`Authorized through ${user.email??"your Google account"}`:"Reconnect Google once to allow research, upload, comments and replies",scopes,capabilities:capabilities("youtube",scopes).filter(([,ready])=>ready).map(([label])=>label),channelHealth:allowed?youtubeHealth:pendingHealth("needs_attention")};
    }
    const saved=map.get(item.platform),config=providerConfig(item.platform as OAuthPlatform),token=connectionToken(saved?.encryptedTokens??null);
    const metadata=token?.metadata,storedName=metadata&&typeof metadata.accountName==="string"?metadata.accountName:undefined;
    const expired=Boolean(token?.expiresAt&&Date.parse(token.expiresAt)<=Date.now());
    const status=expired?"needs_attention" as const:saved?.status??"not_connected" as const;
    const scopes=saved?.scopes??config.scopes;
    const accountName=storedName??(saved?.externalAccountId?`${item.label} account`:undefined);
    const username=metadata&&typeof metadata.username==="string"?metadata.username:undefined;
    const publicMetrics=metadata?.publicMetrics&&typeof metadata.publicMetrics==="object"?metadata.publicMetrics as Record<string,unknown>:undefined;
    const metric=(key:string)=>typeof publicMetrics?.[key]==="number"?publicMetrics[key] as number:0;
    const channelHealth:ChannelHealthView=item.platform==="x"&&status==="connected"&&publicMetrics
      ?{status:"available",label:"Live profile snapshot",summary:"Verified X profile totals. Radar uses recent public Posts only when the connected X project has enough API credits.",metrics:[{label:"Followers",value:compactNumber.format(metric("followers_count"))},{label:"Following",value:compactNumber.format(metric("following_count"))},{label:"Posts",value:compactNumber.format(metric("tweet_count"))}],accountName,accountId:saved?.externalAccountId??undefined,accountUrl:username?`https://x.com/${username}`:undefined,observedAt:saved?.verifiedAt?.toISOString()}
      :pendingHealth(status);
    return{...item,status,accountName,accountId:saved?.externalAccountId??undefined,verifiedAt:saved?.verifiedAt?.toISOString(),tokenExpiresAt:token?.expiresAt,note:saved?(expired?"Access expired. Reconnect to restore live data.":status==="connected"?"Official OAuth connection verified":config.reviewNote??"Connection needs attention"):(item.configured?"Ready for account authorization":config.reviewNote??"Add app credentials in Vercel first"),scopes,capabilities:capabilities(item.platform,scopes).filter(([,ready])=>ready).map(([label])=>label),channelHealth};
  });
}
