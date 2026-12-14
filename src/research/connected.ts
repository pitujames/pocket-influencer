import { randomUUID } from "node:crypto";
import type { Platform } from "@/domain/platforms";
import type { ChannelDNA,SourceEvidence } from "@/domain/contracts";
import type { ResearchSource,ResearchContext,SourceHealth } from "./types";

function health(platform:Platform,label:string,context?:{accessToken?:string;externalAccountId?:string}):SourceHealth{return context?.accessToken?{platform,status:"available",reason:`${label} account signals`}:{platform,status:"needs_connection",reason:`Connect ${label}`}}
async function json(response:Response){if(!response.ok)throw new Error(`Source returned ${response.status}`);return await response.json() as Record<string,unknown>}
function evidence(platform:Platform,url:string,title:string,capturedAt?:string,excerpt?:string,signalType:SourceEvidence["signalType"]="account_history"):SourceEvidence{return{id:randomUUID(),platform,url,title:title.trim().slice(0,240)||`${platform} post`,capturedAt:capturedAt&&Number.isFinite(Date.parse(capturedAt))?capturedAt:new Date().toISOString(),status:"live",excerpt:excerpt?.slice(0,500),signalType}}

function cleanTopic(value:string){return value.replace(/\s*(?:[-–—:]\s*)?\d{1,3}\s*%\s*$/u,"").replace(/[^\p{L}\p{N}\s'-]/gu," ").replace(/\s+/g," ").trim()}
export function buildConnectedTrendQueries(dna:ChannelDNA){
  const niche=cleanTopic(dna.niche).split(" ").slice(0,5).join(" ");
  const region=cleanTopic(dna.regions[0]??"");
  const pillars=dna.pillars.map(cleanTopic).filter(Boolean).slice(0,3);
  return [...new Set([
    pillars[0],
    [pillars[1]??niche,region].filter(Boolean).join(" "),
    [niche,"challenge"].filter(Boolean).join(" "),
    [niche,region].filter(Boolean).join(" "),
  ].map(value=>value.trim()).filter(value=>value.length>=3))].slice(0,4);
}

export const instagramSource:ResearchSource={platform:"instagram",health:context=>health("instagram","Instagram account history",context),async search({accessToken,limit}:ResearchContext){
  if(!accessToken)return[];
  const request=async(fields:string)=>{const url=new URL("https://graph.instagram.com/me/media");url.search=new URLSearchParams({fields,limit:String(Math.min(limit,25)),access_token:accessToken}).toString();return json(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)}))};
  let data:Record<string,unknown>;
  try{data=await request("id,caption,media_type,permalink,timestamp,like_count,comments_count")}catch{data=await request("id,caption,media_type,permalink,timestamp")}
  return(Array.isArray(data.data)?data.data:[]).flatMap(raw=>{const item=raw as Record<string,unknown>;if(typeof item.permalink!=="string")return[];const metrics=[typeof item.media_type==="string"?item.media_type:null,typeof item.like_count==="number"?`${item.like_count} likes`:null,typeof item.comments_count==="number"?`${item.comments_count} comments`:null].filter(Boolean).join(" · ");return[evidence("instagram",item.permalink,typeof item.caption==="string"?item.caption:"Instagram post",typeof item.timestamp==="string"?item.timestamp:undefined,`Own-account signal${metrics?` · ${metrics}`:""}`,"account_history")]})
}};

export const facebookSource:ResearchSource={platform:"facebook",health:context=>health("facebook","Facebook Page history",context),async search({accessToken,externalAccountId,limit}:ResearchContext){
  if(!accessToken||!externalAccountId)return[];
  const request=async(fields:string)=>{const url=new URL(`https://graph.facebook.com/v24.0/${encodeURIComponent(externalAccountId)}/feed`);url.search=new URLSearchParams({fields,limit:String(Math.min(limit,25)),access_token:accessToken}).toString();return json(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)}))};
  let data:Record<string,unknown>;
  try{data=await request("id,message,permalink_url,created_time,shares,reactions.limit(0).summary(true),comments.limit(0).summary(true)")}catch{data=await request("id,message,permalink_url,created_time")}
  return(Array.isArray(data.data)?data.data:[]).flatMap(raw=>{const item=raw as Record<string,unknown>;if(typeof item.permalink_url!=="string")return[];const shares=item.shares&&typeof item.shares==="object"&&typeof(item.shares as Record<string,unknown>).count==="number"?(item.shares as Record<string,unknown>).count:null;const summary=(key:string)=>{const edge=item[key];if(!edge||typeof edge!=="object")return null;const value=(edge as Record<string,unknown>).summary;return value&&typeof value==="object"&&typeof(value as Record<string,unknown>).total_count==="number"?(value as Record<string,unknown>).total_count:null};const metrics=[[summary("reactions"),"reactions"],[summary("comments"),"comments"],[shares,"shares"]].flatMap(([value,label])=>typeof value==="number"?[`${value} ${label}`]:[]).join(" · ");return[evidence("facebook",item.permalink_url,typeof item.message==="string"?item.message:"Facebook post",typeof item.created_time==="string"?item.created_time:undefined,`Own-Page signal${metrics?` · ${metrics}`:""}`,"account_history")]})
}};

export const threadsSource:ResearchSource={platform:"threads",health:context=>health("threads","Threads public keyword search",context),async search({accessToken,limit,dna}:ResearchContext){
  if(!accessToken)return[];
  const collected=new Map<string,SourceEvidence>();
  for(const [index,query] of buildConnectedTrendQueries(dna).entries()){
    if(collected.size>=limit)break;
    const url=new URL("https://graph.threads.net/v1.0/keyword_search");
    url.search=new URLSearchParams({q:query,search_type:index%2===0?"TOP":"RECENT",fields:"id,text,permalink,timestamp,username",limit:String(Math.min(limit,25)),access_token:accessToken}).toString();
    try{const data=await json(await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)}));for(const raw of Array.isArray(data.data)?data.data:[]){const item=raw as Record<string,unknown>;if(typeof item.permalink!=="string")continue;const found=evidence("threads",item.permalink,typeof item.text==="string"?item.text:"Threads post",typeof item.timestamp==="string"?item.timestamp:undefined,[typeof item.username==="string"?`@${item.username}`:null,`Matched: ${query}`].filter(Boolean).join(" · "),"public_trend");collected.set(item.permalink,found);if(collected.size>=limit)break}}catch{}
  }
  if(collected.size)return[...collected.values()].slice(0,limit);
  const fallback=new URL("https://graph.threads.net/v1.0/me/threads");fallback.search=new URLSearchParams({fields:"id,text,permalink,timestamp,username",limit:String(Math.min(limit,25)),access_token:accessToken}).toString();
  const data=await json(await fetch(fallback,{cache:"no-store",signal:AbortSignal.timeout(12000)}));return(Array.isArray(data.data)?data.data:[]).flatMap(raw=>{const item=raw as Record<string,unknown>;return typeof item.permalink==="string"?[evidence("threads",item.permalink,typeof item.text==="string"?item.text:"Threads post",typeof item.timestamp==="string"?item.timestamp:undefined,"Own Threads history—public keyword search returned no usable result","account_history")]:[]})
}};
export const pinterestSource:ResearchSource={platform:"pinterest",health:context=>health("pinterest","Pinterest trends and account history",context),async search({accessToken,limit}:ResearchContext){
  if(!accessToken)return[];const headers={Authorization:`Bearer ${accessToken}`};const collected:SourceEvidence[]=[];
  try{
    const trendUrl=new URL("https://api.pinterest.com/v5/trends/keywords/IN/top/growing");trendUrl.searchParams.set("limit",String(Math.min(limit,50)));
    const trendData=await json(await fetch(trendUrl,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)}));
    const rows=Array.isArray(trendData.trends)?trendData.trends:Array.isArray(trendData.items)?trendData.items:[];
    for(const raw of rows){const item=raw as Record<string,unknown>;const keyword=typeof item.keyword==="string"?item.keyword:typeof item.term==="string"?item.term:null;if(!keyword)continue;const growth=[[item.pct_growth_wow,"WoW"],[item.pct_growth_mom,"MoM"],[item.pct_growth_yoy,"YoY"]].flatMap(([value,label])=>typeof value==="number"?[`${value>0?"+":""}${value}% ${label}`]:[]).join(" · ");collected.push(evidence("pinterest",`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(keyword)}`,keyword,new Date().toISOString(),`Pinterest growing keyword${growth?` · ${growth}`:""}`,"public_trend"));if(collected.length>=limit)break}
  }catch{}
  if(collected.length)return collected.slice(0,limit);
  const url=new URL("https://api.pinterest.com/v5/pins");url.searchParams.set("page_size",String(Math.min(limit,25)));const data=await json(await fetch(url,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)}));return(Array.isArray(data.items)?data.items:[]).flatMap(raw=>{const item=raw as Record<string,unknown>;if(typeof item.id!=="string")return[];const title=typeof item.title==="string"&&item.title?item.title:typeof item.description==="string"?item.description:"Pinterest Pin";return[evidence("pinterest",`https://www.pinterest.com/pin/${item.id}`,title,typeof item.created_at==="string"?item.created_at:undefined,typeof item.description==="string"?item.description:undefined)]})}};
export const snapchatSource:ResearchSource={platform:"snapchat",health(context){return context?.accessToken&&context.externalAccountId&&context.externalAccountId!=="snapchat-oauth"?{platform:"snapchat",status:"available",reason:"Snapchat Spotlight and Public Profile signals"}:{platform:"snapchat",status:context?.accessToken?"unavailable":"needs_connection",reason:context?.accessToken?"Snap allowlisting and Public Profile selection required":"Connect Snapchat"}},async search({accessToken,externalAccountId,limit}:ResearchContext){
  if(!accessToken||!externalAccountId||externalAccountId==="snapchat-oauth")return[];const headers={Authorization:`Bearer ${accessToken}`};
  const [profileData,spotlightData]=await Promise.all([
    json(await fetch(`https://businessapi.snapchat.com/public/v1/public_profiles/${encodeURIComponent(externalAccountId)}`,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)})),
    json(await fetch(`https://businessapi.snapchat.com/public/v1/public_profiles/${encodeURIComponent(externalAccountId)}/spotlights?limit=${Math.min(limit,25)}`,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)})),
  ]);
  const profileRows=Array.isArray(profileData.public_profiles)?profileData.public_profiles:[];const profileWrap=profileRows[0] as Record<string,unknown>|undefined;const profile=profileWrap?.public_profile&&typeof profileWrap.public_profile==="object"?profileWrap.public_profile as Record<string,unknown>:{};const username=typeof profile.snap_user_name==="string"?profile.snap_user_name:"";
  return(Array.isArray(spotlightData.spotlights)?spotlightData.spotlights:[]).flatMap(raw=>{const wrap=raw as Record<string,unknown>;const item=wrap.spotlight&&typeof wrap.spotlight==="object"?wrap.spotlight as Record<string,unknown>:wrap;if(typeof item.id!=="string")return[];const caption=typeof item.caption==="string"&&item.caption?item.caption:"Snapchat Spotlight";const link=typeof item.link==="string"&&item.link.startsWith("https://")?item.link:username?`https://www.snapchat.com/add/${encodeURIComponent(username)}`:"https://www.snapchat.com/spotlight";return[evidence("snapchat",link,caption,typeof item.created_at==="string"?item.created_at:undefined,[username?`@${username}`:null,typeof item.duration==="number"?`${item.duration}s`:null].filter(Boolean).join(" · "),"account_history")]}).slice(0,limit)
}};
export const xSource:ResearchSource={platform:"x",health:context=>process.env.X_BEARER_TOKEN?(process.env.X_API_CREDITS_ENABLED==="true"?{platform:"x",status:"available",reason:"Public X conversations"}:{platform:"x",status:"no_credits",reason:"Token ready · API credits required"}):health("x","X",context),async search({accessToken,externalAccountId,limit,dna}:ResearchContext){
  const bearer=process.env.X_BEARER_TOKEN||accessToken;
  if(!bearer||(process.env.X_BEARER_TOKEN&&process.env.X_API_CREDITS_ENABLED!=="true"))return[];
  const headers={Authorization:`Bearer ${bearer}`};
  const collected=new Map<string,SourceEvidence>();
  for(const query of buildConnectedTrendQueries(dna)){
    if(collected.size>=limit)break;
    const url=new URL("https://api.x.com/2/tweets/search/recent");
    url.search=new URLSearchParams({query:`(${query}) -is:retweet`,max_results:String(Math.max(10,Math.min(limit,100))),"tweet.fields":"created_at,author_id,public_metrics,lang","user.fields":"username,name",expansions:"author_id"}).toString();
    try{
      const payload=await json(await fetch(url,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)}));
      const users=new Map((payload.includes&&typeof payload.includes==="object"&&Array.isArray((payload.includes as Record<string,unknown>).users)?(payload.includes as Record<string,unknown>).users as Array<Record<string,unknown>>:[]).flatMap(user=>typeof user.id==="string"?[[user.id,user] as const]:[]));
      for(const raw of Array.isArray(payload.data)?payload.data:[]){const item=raw as Record<string,unknown>;if(typeof item.id!=="string"||typeof item.text!=="string")continue;const author=typeof item.author_id==="string"?users.get(item.author_id):undefined;const username=author&&typeof author.username==="string"?author.username:undefined;const metrics=item.public_metrics&&typeof item.public_metrics==="object"?item.public_metrics as Record<string,unknown>:undefined;const metric=(key:string)=>typeof metrics?.[key]==="number"?`${metrics[key]} ${key.replace("_count","")}`:null;const found=evidence("x",username?`https://x.com/${username}/status/${item.id}`:`https://x.com/i/status/${item.id}`,item.text,typeof item.created_at==="string"?item.created_at:undefined,[username?`@${username}`:null,metric("like_count"),metric("retweet_count"),`Matched: ${query}`].filter(Boolean).join(" · "),"public_trend");collected.set(item.id,found);if(collected.size>=limit)break}
    }catch{}
  }
  if(collected.size||!externalAccountId)return[...collected.values()].slice(0,limit);
  const own=new URL(`https://api.x.com/2/users/${encodeURIComponent(externalAccountId)}/tweets`);own.search=new URLSearchParams({max_results:String(Math.max(5,Math.min(limit,100))),"tweet.fields":"created_at,public_metrics"}).toString();
  const payload=await json(await fetch(own,{headers,cache:"no-store",signal:AbortSignal.timeout(12000)}));
  return(Array.isArray(payload.data)?payload.data:[]).flatMap(raw=>{const item=raw as Record<string,unknown>;return typeof item.id==="string"&&typeof item.text==="string"?[evidence("x",`https://x.com/i/status/${item.id}`,item.text,typeof item.created_at==="string"?item.created_at:undefined,"Own X history—recent public search returned no usable result","account_history")]:[]});
}};
