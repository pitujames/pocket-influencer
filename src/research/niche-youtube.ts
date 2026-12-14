import "server-only";
import type { ChannelDNA } from "@/domain/contracts";
import { dnaResearchSchema, parseDuration, publicCount, type ResearchVideo } from "@/domain/channel-intelligence";
import { buildDiscoveryPlan, cleanPillar, researchTitleMatchesDNA } from "./query-plan";

const compact = (value: string) => value.replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim().slice(0,180);
export function dnaResearchQueries(dna: ChannelDNA) {
  const plan = buildDiscoveryPlan(dna), region = dna.baseLocation || dna.regions[0] || "";
  const language=dna.languages.some(value=>/hinglish|hindi/i.test(value))?"Hindi":dna.languages.some(value=>/marathi/i.test(value))?"Marathi":dna.languages[0]??"";
  const peopleChallenge=plan.category==="food"&&/challenge|loser|winner|bill|game|dare/i.test([dna.niche,dna.contentFormat,dna.episodeFlow,...dna.pillars].join(" "));
  const format=peopleChallenge?`"food challenge" ${language}`:`${cleanPillar(dna.pillars[0] || dna.contentFormat || dna.niche).split(/\s+/).slice(0,8).join(" ")} ${region}`;
  if(peopleChallenge)return [compact(`food challenge dare game ${region}`),compact(`food challenge friends loser pays bill ${language}`)];
  return [...new Set([
    compact(`${plan.coreTerms[0] || dna.niche} ${region}`),
    compact(format),
  ])].filter(query => query.length >= 3).slice(0,2);
}
type Video = { id?:string; snippet?:{title?:string;channelId?:string;channelTitle?:string;publishedAt?:string}; statistics?:{viewCount?:string};contentDetails?:{duration?:string} };
type Creator = {id?:string;statistics?:{subscriberCount?:string;hiddenSubscriberCount?:boolean};contentDetails?:{relatedPlaylists?:{uploads?:string}}};
export async function findNicheVideos(input:{channelId:string;dnaUpdatedAt:string;dna:ChannelDNA;accessToken:string;ownCreatorId?:string|null;now?:number}) {
  const now = input.now ?? Date.now(), capturedAt = new Date(now).toISOString(), signal = AbortSignal.timeout(50_000);
  const warnings: string[] = [], queries = dnaResearchQueries(input.dna);
  async function api<T>(path:"search"|"videos"|"channels"|"playlistItems", params:Record<string,string>):Promise<T> {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
    url.search = new URLSearchParams(params).toString();
    const response = await fetch(url,{headers:{Authorization:`Bearer ${input.accessToken}`},cache:"no-store",signal:AbortSignal.any([signal,AbortSignal.timeout(12_000)])});
    if (!response.ok) {
      const body = await response.json().catch(()=>null) as {error?:{errors?:Array<{reason?:string}>}}|null;
      const quota = body?.error?.errors?.some(error=>/quota|rateLimit|dailyLimit/i.test(error.reason??""));
      throw new Error(quota ? "Existing YouTube allowance is exhausted. No paid fallback or extra quota was activated." : response.status===401||response.status===403 ? "YouTube research permission is unavailable. Review the existing connection; no new permission or API was activated." : "YouTube research is temporarily unavailable. Saved research is unchanged.");
    }
    return await response.json() as T;
  }
  const language = input.dna.languages.some(value=>/hindi|hinglish/i.test(value)) ? "hi" : input.dna.languages.some(value=>/marathi/i.test(value)) ? "mr" : "en";
  const shortForm=/short|reel/i.test(`${input.dna.niche} ${input.dna.contentFormat??""}`);
  const results = await Promise.allSettled(queries.map((q,index)=>api<{items?:Array<{id?:{videoId?:string}}> }>("search",{
    part:"snippet",type:"video",q,maxResults:"12",order:"relevance",safeSearch:"moderate",
    publishedAfter:new Date(now-(index===0?14:30)*86_400_000).toISOString(),relevanceLanguage:language,...(shortForm?{videoDuration:"short"}:{}),
    ...(/india|thane|mumbai|maharashtra/i.test(input.dna.regions.join(" ")+" "+(input.dna.baseLocation??""))?{regionCode:"IN"}:{}),
  })));
  if(results.length && results.every(result=>result.status==="rejected")) throw new Error((results[0] as PromiseRejectedResult).reason instanceof Error ? (results[0] as PromiseRejectedResult).reason.message : "YouTube research unavailable.");
  const selected = new Map<string,string>();
  results.forEach((result,index)=>{
    if(result.status!=="fulfilled"){warnings.push("One DNA search was unavailable; these results cover only the successful search.");return;}
    for(const item of result.value.items??[])if(item.id?.videoId&&/^[\w-]{11}$/.test(item.id.videoId)&&!selected.has(item.id.videoId))selected.set(item.id.videoId,queries[index]);
  });
  if(!selected.size)return dnaResearchSchema.parse({channelId:input.channelId,dnaUpdatedAt:input.dnaUpdatedAt,queries,capturedAt,videos:[],comparisons:[],warnings:[...warnings,"No matching public videos returned for this DNA search. No results were invented."]});
  const details = await api<{items?:Video[]}>("videos",{part:"snippet,statistics,contentDetails",id:[...selected.keys()].slice(0,24).join(",")});
  const relevantDetails=(details.items??[]).filter(item=>{const duration=parseDuration(item.contentDetails?.duration);return item.snippet?.channelId!==input.ownCreatorId&&researchTitleMatchesDNA(input.dna,item.snippet?.title??"")&&(!shortForm||duration===null||duration<=180);});
  if(relevantDetails.length<(details.items??[]).length)warnings.push("Excluded own-channel uploads, titles without a clear niche topic and videos outside the requested duration. Search relevance alone is not niche evidence.");
  const creators = [...new Set(relevantDetails.map(item=>item.snippet?.channelId).filter((id):id is string=>typeof id==="string"&&/^UC[\w-]{22}$/.test(id)))];
  let creatorRows:Creator[]=[];
  if(creators.length)try{creatorRows=(await api<{items?:Creator[]}>("channels",{part:"statistics,contentDetails",id:creators.join(",")})).items??[];}catch{warnings.push("Creator sizes and baseline access are unavailable; unknown follower counts are not zero.");}
  const byCreator = new Map(creatorRows.map(item=>[item.id,item]));
  function convert(item:Video,query:string):ResearchVideo|null {
    const published = item.snippet?.publishedAt;
    if(!item.id||!/^[\w-]{11}$/.test(item.id)||!item.snippet?.title||!item.snippet.channelId||!/^UC[\w-]{22}$/.test(item.snippet.channelId)||!published||!Number.isFinite(Date.parse(published))||Date.parse(published)>now)return null;
    const creator = byCreator.get(item.snippet.channelId);
    return {id:item.id,title:item.snippet.title.slice(0,300),creatorId:item.snippet.channelId,creator:(item.snippet.channelTitle??item.snippet.channelId).slice(0,160),publishedAt:new Date(published).toISOString(),capturedAt,
      views:publicCount(item.statistics?.viewCount),followers:creator?.statistics?.hiddenSubscriberCount?null:publicCount(creator?.statistics?.subscriberCount),durationSeconds:parseDuration(item.contentDetails?.duration),query};
  }
  const eligible = relevantDetails.flatMap(item=>{const video=convert(item,selected.get(item.id??"")??queries[0]??"");return video?[video]:[];});
  // Give both search intents room, then fill unused slots without extra reads.
  const balanced=queries.flatMap(query=>eligible.filter(video=>video.query===query).slice(0,6));
  const videos=[...new Map([...balanced,...eligible].map(video=>[video.id,video])).values()].slice(0,12);
  const baselineIds = new Set<string>();
  // A local-only search can skew small; a format search can skew big. Use the
  // same three baseline slots across both sizes when those creators exist.
  const candidates=creatorRows.filter(creator=>videos.some(video=>video.creatorId===creator.id)).toSorted((a,b)=>Math.max(...videos.filter(v=>v.creatorId===b.id).map(v=>v.views??0),0)-Math.max(...videos.filter(v=>v.creatorId===a.id).map(v=>v.views??0),0));
  const small=candidates.find(c=>!c.statistics?.hiddenSubscriberCount&&publicCount(c.statistics?.subscriberCount)!==null&&Number(c.statistics?.subscriberCount)<100_000);
  const big=candidates.find(c=>!c.statistics?.hiddenSubscriberCount&&Number(c.statistics?.subscriberCount)>=100_000);
  const chosen=[...new Map([small,big,...candidates].filter((item):item is Creator=>!!item).map(item=>[item.id,item])).values()].slice(0,3);
  await Promise.all(chosen.map(async creator=>{
    const playlistId = creator.contentDetails?.relatedPlaylists?.uploads;
    if(!playlistId)return;
    try{
      const data=await api<{items?:Array<{contentDetails?:{videoId?:string;videoPublishedAt?:string}}> }>("playlistItems",{part:"contentDetails",playlistId,maxResults:"50"});
      const reference=videos.filter(v=>v.creatorId===creator.id).toSorted((a,b)=>(b.views??-1)-(a.views??-1))[0];
      const referenceTime=Date.parse(reference?.publishedAt??capturedAt);
      const rows=(data.items??[]).filter(row=>row.contentDetails?.videoId&&/^[\w-]{11}$/.test(row.contentDetails.videoId)&&!selected.has(row.contentDetails.videoId)).toSorted((a,b)=>Math.abs(Date.parse(a.contentDetails?.videoPublishedAt??"")-referenceTime)-Math.abs(Date.parse(b.contentDetails?.videoPublishedAt??"")-referenceTime));
      for(const row of rows.slice(0,12))baselineIds.add(row.contentDetails!.videoId!);
    }catch{warnings.push("A creator's public comparison uploads were unavailable; missing baselines stay unverified.");}
  }));
  let comparisons:ResearchVideo[]=[];
  if(baselineIds.size)try{
    const data=await api<{items?:Video[]}>("videos",{part:"snippet,statistics,contentDetails",id:[...baselineIds].slice(0,36).join(",")});
    comparisons=(data.items??[]).flatMap(item=>{const video=convert(item,"Same creator's public uploads · comparison only");return video?[video]:[];}).slice(0,36);
  }catch{warnings.push("Public comparison counts could not be confirmed.");}
  return dnaResearchSchema.parse({channelId:input.channelId,dnaUpdatedAt:input.dnaUpdatedAt,queries,capturedAt,videos,comparisons,warnings:[...new Set(warnings)].slice(0,8)});
}
