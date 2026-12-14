import "server-only";
import type {ReplyPlatform} from "@/domain/reply-status";
import {confirmedPostUrl} from "@/domain/post-sharing";
import {googleConnection} from "./google";
import {connectedPlatformToken,providerJson} from "./publish-context";
export type NativeReplyPost={id:string;platform:ReplyPlatform;title:string;caption:string;url:string;publishedAt:string};
export type NativeReplyPage={accountId:string;accountName:string;posts:NativeReplyPost[];nextCursor:string|null};
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"?v as Record<string,unknown>:{};
const string=(v:unknown)=>typeof v==="string"?v:"";
const clean=(v:unknown,max:number)=>string(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").slice(0,max);
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=Date.now()+60000?new Date(v).toISOString():null;
async function read(url:URL,token:string){return providerJson(await fetch(url,{headers:{Authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(18000)}));}
function endpoint(base:string,params:Record<string,string>){const url=new URL(base);url.search=new URLSearchParams(params).toString();return url;}
function cursor(data:Record<string,unknown>){const paging=record(data.paging);const value=paging.next?string(record(paging.cursors).after):"";if(paging.next&&!value)throw new Error("The provider returned incomplete pagination.");return value||null;}
function post(platform:ReplyPlatform,item:Record<string,unknown>,overrides:Partial<NativeReplyPost>={}):NativeReplyPost|null{
 const id=overrides.id??string(item.id),publishedAt=date(overrides.publishedAt??item.timestamp??item.created_time),url=confirmedPostUrl(platform,overrides.url??string(item.permalink??item.permalink_url));
 if(!id||id.length>140||!/^[A-Za-z0-9_-]+$/.test(id)||!publishedAt||!url)return null;
 const caption=clean(overrides.caption??item.caption??item.message??item.text??item.description,1200);
 return{id,platform,title:clean(overrides.title??item.title,180)||caption.split("\n")[0].slice(0,160)||`${platform} video · ${publishedAt.slice(0,10)}`,caption,url,publishedAt};
}
/** Only authenticated owner-list edges. No arbitrary pasted URL is fetched. */
export async function fetchNativeReplyPosts(userId:string,channelId:string,platform:ReplyPlatform,after?:string):Promise<NativeReplyPage>{
 if(after&&after.length>2000)throw new Error("Invalid provider cursor.");
 if(platform==="youtube"){
  const connection=await googleConnection(userId);if(!connection?.accessToken||!connection.hasYouTube)throw new Error("Reconnect YouTube first.");const token=connection.accessToken;
  const identity=await read(endpoint("https://www.googleapis.com/youtube/v3/channels",{part:"snippet,contentDetails",mine:"true"}),token);const owner=record(Array.isArray(identity.items)?identity.items[0]:null),accountId=string(owner.id),playlist=string(record(record(owner.contentDetails).relatedPlaylists).uploads);if(!accountId||!playlist)throw new Error("YouTube owner identity unavailable.");
  const entries=await read(endpoint("https://www.googleapis.com/youtube/v3/playlistItems",{part:"contentDetails",playlistId:playlist,maxResults:"50",...(after?{pageToken:after}:{})}),token);if(!Array.isArray(entries.items))throw new Error("YouTube list unavailable.");
  const ids=entries.items.map(v=>string(record(record(v).contentDetails).videoId)).filter(Boolean);let posts:NativeReplyPost[]=[];
  if(ids.length){const videos=await read(endpoint("https://www.googleapis.com/youtube/v3/videos",{part:"snippet,status",id:ids.join(",")}),token);if(!Array.isArray(videos.items))throw new Error("YouTube public status unavailable.");posts=videos.items.flatMap(v=>{const item=record(v),snippet=record(item.snippet),status=record(item.status);if(string(snippet.channelId)!==accountId||status.privacyStatus!=="public"||status.uploadStatus!=="processed")return[];const value=post(platform,item,{title:string(snippet.title),caption:string(snippet.description),publishedAt:string(snippet.publishedAt),url:`https://www.youtube.com/watch?v=${encodeURIComponent(string(item.id))}`});return value?[value]:[];});}
  return{accountId,accountName:clean(record(owner.snippet).title,120)||"YouTube channel",posts,nextCursor:string(entries.nextPageToken)||null};
 }
 const connection=await connectedPlatformToken(channelId,platform);if(!connection)throw new Error(`Reconnect ${platform} first.`);const token=connection.accessToken;
 const version=process.env.META_GRAPH_VERSION??"v24.0";
 const root=platform==="instagram"?"https://graph.instagram.com":platform==="threads"?"https://graph.threads.net/v1.0":`https://graph.facebook.com/${version}`;
 const identity=await read(endpoint(`${root}/me`,{fields:platform==="facebook"?"id,name":"id,username"}),token);
 const accountId=string(identity.id);if(accountId!==connection.externalAccountId)throw new Error("The connected account changed. Reconnect before importing.");
 const base=platform==="instagram"?`${root}/${encodeURIComponent(accountId)}/media`:platform==="threads"?`${root}/${encodeURIComponent(accountId)}/threads`:`${root}/${encodeURIComponent(accountId)}/published_posts`;
 const fields=platform==="instagram"?"id,caption,media_type,permalink,timestamp":platform==="threads"?"id,text,media_type,permalink,timestamp":"id,message,permalink_url,created_time,attachments{media_type,type,target,subattachments}";
 const data=await read(endpoint(base,{fields,limit:"50",...(after?{after}:{})}),token);if(!Array.isArray(data.data))throw new Error("The provider returned no readable video list.");
 const posts=data.data.flatMap(v=>{const item=record(v);if(platform==="facebook"){const attachments=record(item.attachments);const video=(Array.isArray(attachments.data)?attachments.data:[]).some(v=>{const attachment=record(v);return string(attachment.media_type)==="video"||string(attachment.type).includes("video");});if(!video)return[];}else if(item.media_type!=="VIDEO")return[];const value=post(platform,item);return value?[value]:[];});
 return{accountId,accountName:clean(identity.username??identity.name,120)||`${platform} account`,posts,nextCursor:cursor(data)};
}

/** Recheck the connected account before attaching a cached native post. */
export async function nativeReplyAccountIdentity(userId:string,channelId:string,platform:ReplyPlatform){
 if(platform==="youtube"){const connection=await googleConnection(userId);if(!connection?.accessToken||!connection.hasYouTube)throw new Error("YouTube unavailable.");const data=await read(endpoint("https://www.googleapis.com/youtube/v3/channels",{part:"snippet",mine:"true"}),connection.accessToken);const item=record(Array.isArray(data.items)?data.items[0]:null);if(!string(item.id))throw new Error("YouTube identity unavailable.");return string(item.id);}
 const connection=await connectedPlatformToken(channelId,platform);if(!connection)throw new Error("Account unavailable.");const root=platform==="instagram"?"https://graph.instagram.com":platform==="threads"?"https://graph.threads.net/v1.0":`https://graph.facebook.com/${process.env.META_GRAPH_VERSION??"v24.0"}`;const item=await read(endpoint(`${root}/me`,{fields:"id"}),connection.accessToken);if(string(item.id)!==connection.externalAccountId)throw new Error("Account changed.");return string(item.id);
}

