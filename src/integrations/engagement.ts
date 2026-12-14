import "server-only";

import type { Platform } from "@/domain/platforms";
import { providerJson } from "./publish-context";
import type {AdvancedAnalyticsStatus} from "@/domain/analytics-status";
import {parseDuration} from "@/domain/channel-intelligence";

export type RemoteComment = {
  id: string;
  authorName: string;
  authorId?: string;
  body: string;
  postedAt?: Date;
};

export class CommentAccessError extends Error {}

const asRecord = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const asString = (value: unknown) => typeof value === "string" ? value : "";
const asDate = (value: unknown) => typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Date(value) : undefined;

async function commentPages(endpoint:URL,accessToken:string,youtube:boolean,onTruncated?:()=>void){
 const result:unknown[]=[];const seen=new Set<string>();const deadline=Date.now()+30_000;
 for(let page=0;page<5;page++){
  const remaining=deadline-Date.now();if(remaining<500){onTruncated?.();break;}
  const data=await providerJson(await fetch(endpoint,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(Math.min(20_000,remaining))}));
  const items=youtube?data.items:data.data;
  if(!Array.isArray(items))throw new CommentAccessError("The platform returned no readable comment list. Recheck account access; this is not a verified empty conversation.");
  result.push(...items);
  const paging=asRecord(data.paging);
  const cursor=youtube?asString(data.nextPageToken):paging.next?asString(asRecord(paging.cursors).after):"";
  if(!cursor){if(paging.next)onTruncated?.();break;}
  if(seen.has(cursor)||page===4){onTruncated?.();break;}
  seen.add(cursor);endpoint.searchParams.set(youtube?"pageToken":"after",cursor);
 }
 const ids=new Set<string>();return result.filter(item=>{const id=asString(asRecord(item).id);if(!id)return true;if(ids.has(id))return false;ids.add(id);return true;});
}

export async function fetchRemoteComments(platform: Platform, postId: string, accessToken: string,options:{onTruncated?:()=>void}={}): Promise<RemoteComment[]> {
  if (platform === "youtube") {
    const url = new URL("https://www.googleapis.com/youtube/v3/commentThreads");
    url.search = new URLSearchParams({ part: "snippet", videoId: postId, maxResults: "100", order: "time", textFormat: "plainText" }).toString();
    const items=await commentPages(url,accessToken,true,options.onTruncated);
    return items.flatMap(raw => {
      const thread = asRecord(raw), snippet = asRecord(thread.snippet), comment = asRecord(snippet.topLevelComment), commentSnippet = asRecord(comment.snippet);
      const id = asString(comment.id), body = asString(commentSnippet.textDisplay) || asString(commentSnippet.textOriginal);
      return id && body ? [{ id, body, authorId:asString(asRecord(commentSnippet.authorChannelId).value)||undefined, authorName: asString(commentSnippet.authorDisplayName) || "Viewer", postedAt: asDate(commentSnippet.publishedAt) }] : [];
    });
  }

  if (platform === "instagram") {
    const url = new URL(`https://graph.instagram.com/${encodeURIComponent(postId)}/comments`);
    url.search = new URLSearchParams({ fields: "id,text,from,username,timestamp", limit: "100", access_token: accessToken }).toString();
    const items=await commentPages(url,accessToken,false,options.onTruncated);
    if(items.length===0){
      const media=new URL(`https://graph.instagram.com/${encodeURIComponent(postId)}`);
      media.search=new URLSearchParams({fields:"comments_count",access_token:accessToken}).toString();
      const metadata=await providerJson(await fetch(media,{cache:"no-store",signal:AbortSignal.timeout(20_000)}));
      if(typeof metadata.comments_count==="number"&&metadata.comments_count>0)throw new CommentAccessError(`Instagram reports ${metadata.comments_count} comment(s), but its API returned no comment details. Reply delivery is blocked; check Meta app live access and comment visibility.`);
    }
    return items.flatMap(raw => {
      const item = asRecord(raw), from=asRecord(item.from), id = asString(item.id), body = asString(item.text);
      return id && body ? [{ id, body, authorId:asString(from.id)||undefined, authorName: asString(from.username)||asString(item.username)||"Viewer", postedAt: asDate(item.timestamp) }] : [];
    });
  }

  if (platform === "facebook") {
    const version = process.env.META_GRAPH_VERSION ?? "v24.0";
    const url = new URL(`https://graph.facebook.com/${version}/${encodeURIComponent(postId)}/comments`);
    url.search = new URLSearchParams({ fields: "id,from,message,created_time", limit: "100", access_token: accessToken }).toString();
    const items=await commentPages(url,accessToken,false,options.onTruncated);
    return items.flatMap(raw => {
      const item = asRecord(raw), from = asRecord(item.from), id = asString(item.id), body = asString(item.message);
      return id && body ? [{ id, body, authorId:asString(from.id)||undefined,authorName: asString(from.name) || "Viewer", postedAt: asDate(item.created_time) }] : [];
    });
  }

  if (platform === "threads") {
    const url = new URL(`https://graph.threads.net/v1.0/${encodeURIComponent(postId)}/replies`);
    url.search = new URLSearchParams({ fields: "id,text,username,timestamp", limit: "100", access_token: accessToken }).toString();
    const items=await commentPages(url,accessToken,false,options.onTruncated);
    return items.flatMap(raw => {
      const item = asRecord(raw), id = asString(item.id), body = asString(item.text);
      // Preserve identity for owner filtering even when an image/GIF reply has no text.
      return id ? [{ id, body, authorName: asString(item.username) || "Viewer", postedAt: asDate(item.timestamp) }] : [];
    });
  }

  throw new Error(`${platform} comment sync is not available through its connected publishing API.`);
}

export async function postRemoteReply(platform: Platform, commentId: string, accountId: string, accessToken: string, message: string,options:{onContainerCreated?:(id:string)=>Promise<void>}={}) {
  if (platform === "youtube") {
    return providerJson(await fetch("https://www.googleapis.com/youtube/v3/comments?part=snippet", {
      method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ snippet: { parentId: commentId, textOriginal: message } }), cache: "no-store", signal: AbortSignal.timeout(20_000),
    }));
  }
  if (platform === "instagram") {
    return providerJson(await fetch(`https://graph.instagram.com/${encodeURIComponent(commentId)}/replies`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ message, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20_000) }));
  }
  if (platform === "facebook") {
    const version = process.env.META_GRAPH_VERSION ?? "v24.0";
    return providerJson(await fetch(`https://graph.facebook.com/${version}/${encodeURIComponent(commentId)}/comments`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ message, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20_000) }));
  }
  if (platform === "threads") {
    const base = "https://graph.threads.net/v1.0";
    const created = await providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/threads`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ media_type: "TEXT", text: message, reply_to_id: commentId, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20_000) }));
    if (typeof created.id !== "string") throw new Error("Threads did not create the reply container.");
    // Keep the container receipt before publishing; an uncertain send is never
    // retried by creating another container.
    await options.onContainerCreated?.(created.id);
    let ready=false;
    const deadline=Date.now()+30_000;
    for(let attempt=0;attempt<15&&Date.now()<deadline;attempt++){
      if(attempt)await new Promise(resolve=>setTimeout(resolve,1500));
      const statusUrl=new URL(`${base}/${encodeURIComponent(created.id)}`);statusUrl.searchParams.set("fields","status,error_message");
      const state=await providerJson(await fetch(statusUrl,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12_000)}));
      if(state.status==="FINISHED"){ready=true;break;}
      if(["ERROR","EXPIRED","PUBLISHED"].includes(String(state.status)))throw new Error("Threads reply container needs review. No new reply was created.");
    }
    if(!ready)throw new Error("Threads reply is still processing. Check its saved container before another attempt.");
    return providerJson(await fetch(`${base}/${encodeURIComponent(accountId)}/threads_publish`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: created.id, access_token: accessToken }), cache: "no-store", signal: AbortSignal.timeout(20_000) }));
  }
  throw new Error(`${platform} replies are not supported by this connection.`);
}

export async function fetchRemoteMetrics(platform: Platform, postId: string, accessToken: string, options:{scope?:string;publishedAt?:Date|null}={}) {
  if (platform === "youtube") {
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    const canReadOwnFile=Boolean(options.scope?.includes("youtube.readonly")||options.scope?.includes("youtube.force-ssl"));
    url.search = new URLSearchParams({ part: canReadOwnFile?"statistics,contentDetails,fileDetails":"statistics,contentDetails", id: postId,fields:canReadOwnFile?"items(statistics,contentDetails(duration),fileDetails(videoStreams(widthPixels,heightPixels)))":"items(statistics,contentDetails(duration))" }).toString();
    let response=await fetch(url,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(20_000)});
    if(!response.ok&&canReadOwnFile&&response.status===403){
      // Some owner grants do not expose file metadata. Keep basic analytics working;
      // missing orientation must not become an invented format or a reconnect loop.
      url.search=new URLSearchParams({part:"statistics,contentDetails",id:postId}).toString();
      response=await fetch(url,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(20_000)});
    }
    const data = await providerJson(response);
    const item = asRecord(Array.isArray(data.items) ? data.items[0] : undefined), stats = asRecord(item.statistics);
    const number = (value: unknown) => typeof value === "string" && /^\d+$/.test(value) ? Number(value) : undefined;
    const metrics:{views?:number;likes?:number;comments?:number;durationSeconds?:number;verticalVideo?:number;watchTimeSeconds?:number;averageViewDurationSeconds?:number;averageViewPercentage?:number;subscribersGained?:number;advancedAnalyticsStatus:AdvancedAnalyticsStatus}={ views: number(stats.viewCount), likes: number(stats.likeCount), comments: number(stats.commentCount),advancedAnalyticsStatus:options.scope?.includes("yt-analytics.readonly")?"unavailable":"permission_missing" };
    const duration=parseDuration(asRecord(item.contentDetails).duration);if(duration!==null)metrics.durationSeconds=duration;
    const videoStreams=asRecord(item.fileDetails).videoStreams;
    const stream=asRecord(Array.isArray(videoStreams)?videoStreams[0]:null);
    if(typeof stream.widthPixels==="number"&&stream.widthPixels>0&&typeof stream.heightPixels==="number"&&stream.heightPixels>0)metrics.verticalVideo=stream.heightPixels>stream.widthPixels?1:0;
    if(options.scope?.includes("yt-analytics.readonly")){
      try{
        const report=new URL("https://youtubeanalytics.googleapis.com/v2/reports");
        report.search=new URLSearchParams({ids:"channel==MINE",startDate:(options.publishedAt??new Date("2009-01-01")).toISOString().slice(0,10),endDate:new Date().toISOString().slice(0,10),metrics:"estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained",filters:`video==${postId}`}).toString();
        const response=await fetch(report,{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(15_000),cache:"no-store"});
        if(response.ok){const data=await response.json() as {columnHeaders?:Array<{name:string}>;rows?:number[][]};const row=data.rows?.[0];metrics.advancedAnalyticsStatus=row?"verified":"pending";if(row){const values=new Map(data.columnHeaders?.map((col,index)=>[col.name,row[index]]));const get=(key:string)=>{const value=values.get(key);return typeof value==="number"&&Number.isFinite(value)&&value>=0?value:undefined;};const minutes=get("estimatedMinutesWatched");metrics.watchTimeSeconds=minutes===undefined?undefined:minutes*60;metrics.averageViewDurationSeconds=get("averageViewDuration");metrics.averageViewPercentage=get("averageViewPercentage");metrics.subscribersGained=get("subscribersGained");}}
        else {const error=asRecord(asRecord(await response.json()).error);const errors=Array.isArray(error.errors)?error.errors:[];const details=Array.isArray(error.details)?error.details:[];metrics.advancedAnalyticsStatus=errors.some(item=>asRecord(item).reason==="accessNotConfigured")||details.some(item=>asRecord(item).reason==="SERVICE_DISABLED")?"service_disabled":response.status===401||response.status===403?"permission_missing":"unavailable";}
      }catch{/* Basic metrics stay usable when advanced analytics is unavailable. */}
    }
    return metrics;
  }
  if (platform === "instagram") {
    const url = new URL(`https://graph.instagram.com/${encodeURIComponent(postId)}`);
    url.search = new URLSearchParams({ fields: "like_count,comments_count", access_token: accessToken }).toString();
    const data = await providerJson(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) }));
    // Request independently: an unsupported Reel metric must not hide saves,
    // shares, or the already verified basic counts. Never synthesize zero.
    const names=["saved","shares","reach","views","ig_reels_avg_watch_time","ig_reels_video_view_total_time"];
    const measured=await Promise.all(names.map(async name=>{
      try{
        const endpoint=new URL(`https://graph.instagram.com/${encodeURIComponent(postId)}/insights`);endpoint.searchParams.set("metric",name);
        const result=await providerJson(await fetch(endpoint,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store",signal:AbortSignal.timeout(12_000)}));
        const entry=asRecord((Array.isArray(result.data)?result.data:[]).find(raw=>asRecord(raw).name===name));
        const value=asRecord(entry.total_value).value??asRecord(Array.isArray(entry.values)?entry.values[0]:undefined).value;
        return [name,typeof value==="number"&&Number.isFinite(value)&&value>=0?value:undefined] as const;
      }catch{return [name,undefined] as const;}
    }));
    const values=new Map(measured),seconds=(key:string)=>{const value=values.get(key);return value===undefined?undefined:value/1000;};
    return { likes: typeof data.like_count === "number" ? data.like_count : undefined, comments: typeof data.comments_count === "number" ? data.comments_count : undefined,saves:values.get("saved"),shares:values.get("shares"),reach:values.get("reach"),views:values.get("views"),averageViewDurationSeconds:seconds("ig_reels_avg_watch_time"),watchTimeSeconds:seconds("ig_reels_video_view_total_time") };
  }
  if (platform === "facebook") {
    const version = process.env.META_GRAPH_VERSION ?? "v24.0";
    const url = new URL(`https://graph.facebook.com/${version}/${encodeURIComponent(postId)}`);
    url.search = new URLSearchParams({ fields: "comments.limit(0).summary(true),likes.limit(0).summary(true)", access_token: accessToken }).toString();
    const data = await providerJson(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) }));
    const count = (value: unknown) => { const summary = asRecord(asRecord(value).summary); return typeof summary.total_count === "number" ? summary.total_count : undefined; };
    return { likes: count(data.likes), comments: count(data.comments) };
  }
  if (platform === "threads") {
    const url = new URL(`https://graph.threads.net/v1.0/${encodeURIComponent(postId)}/insights`);
    url.search = new URLSearchParams({ metric: "views,likes,replies,reposts,quotes,shares", access_token: accessToken }).toString();
    const data = await providerJson(await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) }));
    const values = new Map<string, number>();
    for (const raw of Array.isArray(data.data) ? data.data : []) { const item = asRecord(raw); if (typeof item.name === "string") { const first = asRecord(Array.isArray(item.values) ? item.values[0] : undefined); if (typeof first.value === "number") values.set(item.name, first.value); } }
    return { views: values.get("views"), likes: values.get("likes"), comments: values.get("replies"), shares:values.get("shares"),reposts:values.get("reposts"),quotes:values.get("quotes") };
  }
  throw new Error(`${platform} analytics sync is not available through its connected publishing API.`);
}
