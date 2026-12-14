import { randomUUID } from "node:crypto";
import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import type { ResearchSource } from "./types";
import { buildDiscoveryPlan,cleanPillar } from "./query-plan";

type SearchResponse = {
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      description?: string;
      publishedAt?: string;
      channelTitle?: string;
    };
  }>;
};
type VideoDetailsResponse={items?:Array<{id?:string;statistics?:{viewCount?:string;likeCount?:string;commentCount?:string};contentDetails?:{duration?:string}}>};
type CommentResponse={items?:Array<{id?:string;snippet?:{topLevelComment?:{id?:string;snippet?:{textDisplay?:string;publishedAt?:string;likeCount?:number;authorDisplayName?:string}}}}>};

const fillerWords = new Set([
  "a", "an", "and", "around", "at", "for", "from", "in", "into", "is", "of", "on", "or", "the", "to", "with",
  "content", "creator", "entertainment", "local", "video", "videos",
]);

function conciseWords(value: string, maximum: number) {
  const seen = new Set<string>();
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(word => word.length > 1 && !fillerWords.has(word) && !seen.has(word) && (seen.add(word), true))
    .slice(0, maximum);
}

function compact(value: string, maximum = 90) {
  return value.replace(/\s+/g, " ").trim().slice(0, maximum).trim();
}

/** Percentages describe the creator's content mix; they are not search keywords. */
export function cleanPillarLabel(value: string) {
  return cleanPillar(value);
}

export function buildChallengeQueries(dna: ChannelDNA) {
  const plan = buildDiscoveryPlan(dna);
  const language = dna.languages.some(item => /hindi|hinglish/i.test(item)) ? "Hindi" : compact(dna.languages[0] ?? "", 20);
  return plan.category === "food"
    ? [`food challenge loser pays ${language}`, `friends subscriber food game challenge ${language}`]
    : [compact(`${dna.contentFormat ?? dna.niche} creative format ${language}`)];
}

/** Build focused searches from the creator's DNA without sending the full profile as one over-specific query. */
export function buildYouTubeQueries(dna: ChannelDNA) {
  const plan=buildDiscoveryPlan(dna);
  const region = compact(dna.regions[0] ?? "India", 28);
  const language = dna.languages.some(item => /hindi|hinglish/i.test(item)) ? "Hindi" : compact(dna.languages[0] ?? "", 20);
  const niche = conciseWords(dna.niche, 5);
  const firstPillar = conciseWords(cleanPillarLabel(dna.pillars[0] ?? ""), 5);
  const secondPillar = conciseWords(cleanPillarLabel(dna.pillars[1] ?? ""), 5);
  const core = [...new Set([...firstPillar, ...niche])].slice(0, 5).join(" ");
  const broad = niche.filter(word => !/thane|mumbai|maharashtra/i.test(word)).slice(0, 4).join(" ");

  return [
    ...plan.marketQueries.slice(0,2).map(query=>compact(`${query} shorts`)),
    ...buildChallengeQueries(dna),
    ...plan.competitorQueries.map(query=>compact(query)),
    ...plan.marketQueries.slice(0,4).map(query=>compact(`${query} shorts`)),
    compact([core, region, "shorts"].filter(Boolean).join(" ")),
    compact([secondPillar.join(" ") || broad, language, "challenge"].filter(Boolean).join(" ")),
    compact([broad || core || "creator trends", region].filter(Boolean).join(" ")),
    compact([broad || "food challenge", "India viral format"].filter(Boolean).join(" ")),
  ].filter((query, index, queries) => query.length >= 3 && queries.indexOf(query) === index).slice(0,10);
}

async function searchYouTube({ query, days, maximum, key, accessToken, relevanceLanguage }: {
  query: string;
  days: number;
  maximum: number;
  key?: string;
  accessToken?: string;
  relevanceLanguage: string;
}) {
  const publishedAfter = new Date(Date.now() - days * 86_400_000).toISOString();
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  const params: Record<string, string> = {
    part: "snippet",
    type: "video",
    order: "viewCount",
    maxResults: String(Math.min(maximum, 25)),
    q: query,
    publishedAfter,
    regionCode: "IN",
    relevanceLanguage,
    safeSearch: "moderate",
    videoDuration: "short",
  };
  if (key) params.key = key;
  url.search = new URLSearchParams(params).toString();

  const response = await fetch(url, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`YouTube research failed (${response.status})`);
  return await response.json() as SearchResponse;
}

async function youtubeJson(path:string,params:Record<string,string>,key?:string,accessToken?:string){
  const url=new URL(`https://www.googleapis.com/youtube/v3/${path}`);if(key)params.key=key;url.search=new URLSearchParams(params).toString();
  const response=await fetch(url,{headers:accessToken?{Authorization:`Bearer ${accessToken}`}:{},cache:"no-store",signal:AbortSignal.timeout(12_000)});
  if(!response.ok)throw new Error(`YouTube ${path} failed (${response.status})`);
  return await response.json() as unknown;
}

function humanCount(value?:string){const number=Number(value);return Number.isFinite(number)?number.toLocaleString("en-IN"):null}
function plainText(value:string){return value.replace(/<br\s*\/?\s*>/gi," ").replace(/<[^>]+>/g," ").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&").replace(/\s+/g," ").trim()}
function questionLike(value:string){return /\?|\b(?:where|which|what|why|how|best|price|cost|recommend|kaha|kidar|kaun|konsa|kyu|kaise|kitna|kab)\b/i.test(value)}

export const youtubeSource: ResearchSource = {
  platform: "youtube",
  health(context) {
    return process.env.YOUTUBE_API_KEY || context?.accessToken
      ? { platform: "youtube", status: "available", reason: "YouTube Data API" }
      : { platform: "youtube", status: "needs_connection", reason: "Connect Google with YouTube permission" };
  },
  async search({ dna, limit, accessToken }) {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key && !accessToken) return [];

    const plan=buildDiscoveryPlan(dna),queries = buildYouTubeQueries(dna),competitorQueries=new Set(plan.competitorQueries.map(query=>compact(query)));
    const challengeQueries=new Set(buildChallengeQueries(dna));
    const relevanceLanguage = dna.languages.some(item => /hindi|hinglish/i.test(item)) ? "hi" : "en";
    const marketItems = new Map<string, {item:NonNullable<SearchResponse["items"]>[number];query:string}>();
    const competitorItems = new Map<string, {item:NonNullable<SearchResponse["items"]>[number];query:string}>();
    const challengeItems = new Map<string, {item:NonNullable<SearchResponse["items"]>[number];query:string}>();

    // Inspect every named competitor, then keep their evidence to a minority of the
    // final source mix so broad market demand still drives the opportunity radar.
    // Keep the same ten-search ceiling, but actually search game formats instead
    // of stopping after the first restaurant query fills the result buffer.
    const searches=await Promise.allSettled(queries.map((query,index)=>searchYouTube({
        query,
        days: competitorQueries.has(query)?180:index === 0 ? 45 : index === 1 ? 120 : 365,
        maximum: competitorQueries.has(query)?2:Math.min(limit,8),
        key,
        accessToken,
        relevanceLanguage,
      })));
    for (const [index,result] of searches.entries()) {
      if(result.status!=="fulfilled")continue;
      const data=result.value;
      const competitorQuery=competitorQueries.has(queries[index]);
      const target=competitorQuery?competitorItems:challengeQueries.has(queries[index])?challengeItems:marketItems;
      const before=target.size;
      for (const item of data.items ?? []) {
        const videoId = item.id?.videoId;
        if (videoId&&!target.has(videoId))target.set(videoId, {item,query:queries[index]});
        if(competitorQuery&&target.size>before)break;
      }
    }

    if(searches.every(result=>result.status==="rejected"))throw new Error("YouTube research temporarily unavailable");
    // Balanced round-robin: verified places, playable formats and competitors
    // all get a chance. Deduplicate across query groups, not just within one.
    const buckets=[marketItems,challengeItems,competitorItems].map(bucket=>[...bucket.entries()]);
    const selected:Array<[string,{item:NonNullable<SearchResponse["items"]>[number];query:string}]>=[];
    const selectedIds=new Set<string>();
    const maximum=Math.max(0,Math.min(limit,8));
    for(let row=0;selected.length<maximum;row++){
      let available=false;
      for(const bucket of buckets){
        const entry=bucket[row];if(!entry)continue;available=true;
        if(!selectedIds.has(entry[0])){selected.push(entry);selectedIds.add(entry[0]);}
        if(selected.length>=maximum)break;
      }
      if(!available)break;
    }
    const details=new Map<string,NonNullable<VideoDetailsResponse["items"]>[number]>();
    if(selected.length){
      try{
        const data=await youtubeJson("videos",{part:"statistics,contentDetails",id:selected.map(([id])=>id).join(",")},key,accessToken) as VideoDetailsResponse;
        for(const item of data.items??[])if(typeof item.id==="string")details.set(item.id,item);
      }catch{}
    }
    const videos=selected.flatMap(([videoId,entry])=>{
      const item=entry.item;
      const title = item.snippet?.title;
      if (!title) return [];
      const stats=details.get(videoId)?.statistics;
      const ageDays=Math.max(1,Math.round((Date.now()-Date.parse(item.snippet?.publishedAt??new Date().toISOString()))/86_400_000));
      const views=Number(stats?.viewCount),likes=Number(stats?.likeCount),comments=Number(stats?.commentCount);
      return [{
        id: randomUUID(),
        platform: "youtube" as const,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        title,
        capturedAt: item.snippet?.publishedAt ?? new Date().toISOString(),
        status: "live" as const,
        signalType: "public_trend" as const,
        excerpt: [item.snippet?.channelTitle,humanCount(stats?.viewCount)&&`${humanCount(stats?.viewCount)} views`,Number.isFinite(views)&&views>0?`${Math.round(views/ageDays).toLocaleString("en-IN")} views/day`:null,humanCount(stats?.likeCount)&&`${humanCount(stats?.likeCount)} likes`,Number.isFinite(views)&&views>0&&Number.isFinite(likes)?`${(likes/views*100).toFixed(1)}% like rate`:null,humanCount(stats?.commentCount)&&`${humanCount(stats?.commentCount)} comments`,Number.isFinite(views)&&views>0&&Number.isFinite(comments)?`${(comments/views*100).toFixed(2)}% comment rate`:null,`Matched: ${entry.query}`,item.snippet?.description].filter(Boolean).join(" · ").slice(0, 500),
      }];
    });
    const questions:SourceEvidence[]=[];
    for(const [videoId,entry] of selected.slice(0,3)){
      if(videos.length+questions.length>=limit)break;
      try{
        const data=await youtubeJson("commentThreads",{part:"snippet",videoId,order:"relevance",maxResults:"20",textFormat:"html"},key,accessToken) as CommentResponse;
        for(const row of data.items??[]){
          const comment=row.snippet?.topLevelComment?.snippet,text=comment?.textDisplay?plainText(comment.textDisplay):"";
          if(text.length<12||!questionLike(text))continue;
          const commentId=row.snippet?.topLevelComment?.id??row.id;
          questions.push({id:randomUUID(),platform:"youtube",url:`https://www.youtube.com/watch?v=${videoId}${commentId?`&lc=${encodeURIComponent(commentId)}`:""}`,title:`Audience asks: ${compact(text,220)}`,capturedAt:comment?.publishedAt??new Date().toISOString(),status:"live",signalType:"community_question",excerpt:[comment?.authorDisplayName,typeof comment?.likeCount==="number"?`${comment.likeCount} likes`:null,`Under: ${entry.item.snippet?.title??videoId}`].filter(Boolean).join(" · ").slice(0,500)});
          if(videos.length+questions.length>=limit)break;
        }
      }catch{}
    }
    return [...videos,...questions].slice(0,limit);
  },
};
