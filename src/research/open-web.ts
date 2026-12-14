import { randomUUID } from "node:crypto";
import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import type { ResearchContext, ResearchSource } from "./types";
import { buildDiscoveryPlan } from "./query-plan";

function compact(value:string,maximum=120){return value.replace(/\s+/g," ").trim().slice(0,maximum)}
function clean(value:string){return compact(value.replace(/\s*(?:[-–—:|]\s*)?\d{1,3}\s*%\s*$/u,""),80)}
function topics(dna:ChannelDNA){return buildDiscoveryPlan(dna).marketQueries.slice(0,3)}

type GdeltArticle={url?:string;url_mobile?:string;title?:string;seendate?:string;domain?:string;language?:string;sourcecountry?:string};

/** Near-real-time editorial/news pulse. It is supporting evidence, never proof that a social format is viral. */
export const gdeltSource:ResearchSource={
  platform:"gdelt",
  health(){return{platform:"gdelt",status:"available",reason:"Open global and local news pulse"}},
  async search({dna,limit}:ResearchContext){
    const found=new Map<string,SourceEvidence>();
    for(const query of topics(dna)){
      if(found.size>=limit)break;
      try{
        const url=new URL("https://api.gdeltproject.org/api/v2/doc/doc");
        url.search=new URLSearchParams({query,mode:"ArtList",maxrecords:String(Math.min(25,limit)),format:"json",sort:"HybridRel",timespan:"3months"}).toString();
        const response=await fetch(url,{headers:{"User-Agent":"CreatorCrew/1.0 opportunity-radar"},cache:"no-store",signal:AbortSignal.timeout(12_000)});
        if(!response.ok)continue;
        const payload=await response.json() as {articles?:GdeltArticle[]};
        for(const article of payload.articles??[]){
          const articleUrl=article.url_mobile||article.url,title=article.title;
          if(!articleUrl||!title||found.has(articleUrl))continue;
          found.set(articleUrl,{id:randomUUID(),platform:"gdelt",url:articleUrl,title:compact(title,240),capturedAt:parseGdeltDate(article.seendate),status:"live",signalType:"public_trend",excerpt:[article.domain,article.sourcecountry,article.language,`Matched news pulse: ${query}`].filter(Boolean).join(" · ").slice(0,500)});
          if(found.size>=limit)break;
        }
      }catch{}
    }
    return[...found.values()].slice(0,limit);
  },
};

function parseGdeltDate(value?:string){
  if(!value)return new Date().toISOString();
  const match=value.match(/^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?(\d{2})?Z?$/);
  if(!match)return Number.isFinite(Date.parse(value))?new Date(value).toISOString():new Date().toISOString();
  return new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]),Number(match[4]??0),Number(match[5]??0),Number(match[6]??0))).toISOString();
}

function wikiLanguage(dna:ChannelDNA){
  const primary=(dna.languages[0]??"").toLowerCase();
  if(primary.includes("hindi"))return"hi";
  if(primary.includes("marathi"))return"mr";
  return"en";
}
function day(date:Date){return date.toISOString().slice(0,10).replaceAll("-","")}
type WikiSearchItem={title?:string;snippet?:string};
type WikiViews={items?:Array<{views?:number;timestamp?:string}>};

/** Independent interest validation from article page-view movement. */
export const wikipediaSource:ResearchSource={
  platform:"wikipedia",
  health(){return{platform:"wikipedia",status:"available",reason:"Open topic-demand movement"}},
  async search({dna,limit}:ResearchContext){
    const language=wikiLanguage(dna),host=`${language}.wikipedia.org`;
    const candidates=new Map<string,WikiSearchItem>();
    for(const query of topics(dna).slice(0,2)){
      try{
        const url=new URL(`https://${host}/w/api.php`);url.search=new URLSearchParams({action:"query",list:"search",srsearch:query,srlimit:"4",format:"json",origin:"*"}).toString();
        const response=await fetch(url,{headers:{"User-Agent":"CreatorCrew/1.0 opportunity-radar"},cache:"no-store",signal:AbortSignal.timeout(10_000)});if(!response.ok)continue;
        const payload=await response.json() as {query?:{search?:WikiSearchItem[]}};
        for(const item of payload.query?.search??[])if(item.title)candidates.set(item.title,item);
      }catch{}
    }
    const end=new Date(Date.now()-86_400_000),start=new Date(end.getTime()-59*86_400_000);
    const result:SourceEvidence[]=[];
    for(const [title,item] of [...candidates].slice(0,Math.min(limit,6))){
      try{
        const article=encodeURIComponent(title.replaceAll(" ","_"));
        const url=`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${host}/all-access/user/${article}/daily/${day(start)}/${day(end)}`;
        const response=await fetch(url,{headers:{"User-Agent":"CreatorCrew/1.0 opportunity-radar"},cache:"no-store",signal:AbortSignal.timeout(10_000)});if(!response.ok)continue;
        const payload=await response.json() as WikiViews,views=(payload.items??[]).map(entry=>entry.views??0);
        if(!views.length)continue;
        const prior=views.slice(0,30).reduce((sum,value)=>sum+value,0),recent=views.slice(-30).reduce((sum,value)=>sum+value,0);
        const growth=prior>0?Math.round((recent-prior)/prior*100):0;
        result.push({id:randomUUID(),platform:"wikipedia",url:`https://${host}/wiki/${article}`,title,capturedAt:new Date().toISOString(),status:"live",signalType:"search_demand",excerpt:[`Recent 30d: ${recent.toLocaleString("en-IN")} views`,`Previous 30d: ${prior.toLocaleString("en-IN")} views`,`Movement: ${growth>=0?"+":""}${growth}%`,compact((item.snippet??"").replace(/<[^>]+>/g," "),180)].filter(Boolean).join(" · ")});
      }catch{}
    }
    return result.toSorted((a,b)=>movement(b.excerpt)-movement(a.excerpt)).slice(0,limit);
  },
};

function movement(value?:string){const match=value?.match(/Movement: ([+-]?\d+)%/);return match?Number(match[1]):0}
