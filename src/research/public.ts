import { randomUUID } from "node:crypto";
import type { SourceEvidence } from "@/domain/contracts";
import type { ResearchContext, ResearchSource } from "./types";
import { buildDiscoveryPlan } from "./query-plan";

function compact(value:string,maximum=160){return value.replace(/\s+/g," ").trim().slice(0,maximum)}
function locale(dna:ResearchContext["dna"]){
  const primary=(dna.languages[0]??"").toLowerCase();
  if(primary.includes("hinglish"))return"en";
  if(primary.includes("hindi"))return"hi";
  if(primary.includes("marathi"))return"mr";
  return"en";
}
function placesKey(){return process.env.GOOGLE_PLACES_API_KEY||process.env.GOOGLE_API_KEY||process.env.YOUTUBE_API_KEY}

type Place={id?:string;displayName?:{text?:string};formattedAddress?:string;rating?:number;userRatingCount?:number;primaryTypeDisplayName?:{text?:string};googleMapsUri?:string;location?:{latitude?:number;longitude?:number}};

const placesFieldMask="places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.googleMapsUri,places.location";
const normalizedLocation=(value:string)=>value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
function haversineKm(a:{latitude:number;longitude:number},b:{latitude:number;longitude:number}){
  const radians=(value:number)=>value*Math.PI/180;
  const dLat=radians(b.latitude-a.latitude),dLon=radians(b.longitude-a.longitude),lat1=radians(a.latitude),lat2=radians(b.latitude);
  const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}

function placeEvidence(place:Place,query:string,extra:string[]=[],center?:{latitude:number;longitude:number}):SourceEvidence|null{
  const name=place.displayName?.text;if(!name)return null;
  const mapsUrl=place.googleMapsUri??`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name,place.formattedAddress].filter(Boolean).join(" "))}`;
  const rating=typeof place.rating==="number"?`${place.rating.toFixed(1)}★`:null;
  const reviews=typeof place.userRatingCount==="number"?`${place.userRatingCount.toLocaleString("en-IN")} reviews`:null;
  const geo=typeof place.location?.latitude==="number"&&typeof place.location.longitude==="number"?{latitude:place.location.latitude,longitude:place.location.longitude}:undefined;
  const distanceKm=geo&&center?Math.round(haversineKm(center,geo)*10)/10:undefined;
  return{id:randomUUID(),platform:"google_places",url:mapsUrl,title:`${name}${place.formattedAddress?` · ${place.formattedAddress}`:""}`,capturedAt:new Date().toISOString(),status:"live",signalType:"local_opportunity",excerpt:[place.primaryTypeDisplayName?.text,rating,reviews,`Matched local intent: ${query}`,typeof distanceKm==="number"?`${distanceKm} km from start`:null,...extra].filter(Boolean).join(" · "),geo,distanceKm};
}

async function searchText(key:string,textQuery:string,maximum:number,plan:ReturnType<typeof buildDiscoveryPlan>,dna:ResearchContext["dna"],body:Record<string,unknown>={}){
  const response=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":key,"X-Goog-FieldMask":placesFieldMask},body:JSON.stringify({textQuery,languageCode:locale(dna),regionCode:"IN",maxResultCount:Math.min(20,maximum),...body}),cache:"no-store",signal:AbortSignal.timeout(12_000)});
  if(!response.ok)return[];
  return((await response.json()) as {places?:Place[]}).places??[];
}

async function resolveStartCenter(key:string,base:string,dna:ResearchContext["dna"]){
  try{
    const response=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":key,"X-Goog-FieldMask":"places.displayName,places.formattedAddress,places.location"},body:JSON.stringify({textQuery:`${base}, Maharashtra, India`,languageCode:locale(dna),regionCode:"IN",maxResultCount:3}),cache:"no-store",signal:AbortSignal.timeout(9_000)});
    if(!response.ok)return undefined;
    const places=((await response.json()) as {places?:Place[]}).places??[];
    const match=places.find(place=>normalizedLocation(`${place.displayName?.text??""} ${place.formattedAddress??""}`).includes(normalizedLocation(base)))??places[0];
    return typeof match?.location?.latitude==="number"&&typeof match.location.longitude==="number"?{latitude:match.location.latitude,longitude:match.location.longitude}:undefined;
  }catch{return undefined}
}

/** Local demand evidence. Places are ingredients for an original comparison, not proof that a place is trending. */
export const googlePlacesSource:ResearchSource={
  platform:"google_places",
  health(){return placesKey()?{platform:"google_places",status:"available",reason:"Local ratings and place demand"}:{platform:"google_places",status:"needs_connection",reason:"Add a Google Places API key"}},
  async search({dna,limit}:ResearchContext){
    const key=placesKey();if(!key)return[];
    const plan=buildDiscoveryPlan(dna),queries=plan.placeQueries.slice(0,6),base=(dna.baseLocation??dna.regions[0]??"India").trim(),baseKey=normalizedLocation(base);
    const found=new Map<string,SourceEvidence>();
    const center=await resolveStartCenter(key,base,dna);
    for(const query of queries){
      if(found.size>=limit)break;
      try{
        for(const place of await searchText(key,query,Math.min(10,limit),plan,dna)){
          const name=place.displayName?.text;if(!name)continue;
          const keyId=place.id??`${name}:${place.formattedAddress??""}`;if(found.has(keyId))continue;
          const item=placeEvidence(place,query,[],center);if(item){const exact=normalizedLocation(`${place.formattedAddress??""} ${name}`).includes(baseKey);item.locationScope=typeof item.distanceKm==="number"?item.distanceKm<=5?"start":item.distanceKm<=12?"nearby":"expanded":exact?"start":"expanded";found.set(keyId,item)}
          if(found.size>=limit)break;
        }
      }catch{}
    }
    // Only widen when the start market could not supply the requested set. Each
    // tier is collected separately so ranking can keep nearby places ahead of
    // farther opportunities instead of mixing the whole city at once.
    if(center&&found.size<limit){
      for(const radiusKm of [5,12,25]){
        if(found.size>=limit)break;
        const query=plan.category==="food"?"popular restaurant food":"popular local place";
        try{
          const places=await searchText(key,query,Math.min(20,limit-found.size),plan,dna,{locationBias:{circle:{center,radius:radiusKm*1000}}});
          for(const place of places){
            const name=place.displayName?.text;if(!name)continue;const keyId=place.id??`${name}:${place.formattedAddress??""}`;if(found.has(keyId))continue;
            const item=placeEvidence(place,`${query} within ${radiusKm} km`,[],center);if(!item||typeof item.distanceKm!=="number"||item.distanceKm>radiusKm*1.15)continue;
            item.locationScope=item.distanceKm<=5?"start":item.distanceKm<=12?"nearby":"expanded";found.set(keyId,item);if(found.size>=limit)break;
          }
        }catch{}
      }
    }
    return[...found.values()].slice(0,limit);
  },
};

function normalized(value:string){return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()}
function venueMentioned(source:SourceEvidence,name:string){
  const text=normalized(`${source.title} ${source.excerpt??""}`),exact=normalized(name);
  if(exact.length>=5&&text.includes(exact))return true;
  const generic=new Set(["and","best","famous","popular","top","cafe","restaurant","hotel","foods","food","corner","kitchen","house","the","thane","mumbai","india"]);
  const tokens=exact.split(" ").filter(word=>word.length>=3&&!generic.has(word));
  const textWords=new Set(text.split(" "));
  return tokens.length>0&&textWords.has(tokens[0])&&tokens.filter(token=>textWords.has(token)).length>=Math.min(2,tokens.length);
}

/** Resolve recent public/social venue mentions back to a real Places listing. */
export async function resolveVenueBuzzPlaces(dna:ResearchContext["dna"],evidence:SourceEvidence[],limit=4){
  const key=placesKey();if(!key)return[];
  const base=(dna.baseLocation??dna.regions[0]??"India").trim();
  const candidates=evidence.filter(item=>item.signalType==="public_trend"&&item.platform!=="google_places"&&Date.now()-Date.parse(item.capturedAt)<=180*86_400_000).slice(0,limit);
  const settled=await Promise.allSettled(candidates.map(async source=>{
    const query=`${source.title} ${base}`;
    const response=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":key,"X-Goog-FieldMask":placesFieldMask},body:JSON.stringify({textQuery:query,languageCode:"en",regionCode:"IN",maxResultCount:3}),cache:"no-store",signal:AbortSignal.timeout(9_000)});
    if(!response.ok)return[];
    const payload=await response.json() as {places?:Place[]};
    const place=(payload.places??[]).find(item=>item.displayName?.text&&venueMentioned(source,item.displayName.text));
    if(!place)return[];
    const item=placeEvidence(place,query,[`Corroborates source: ${source.id}`]);
    return item?[item]:[];
  }));
  const seen=new Set<string>();
  return settled.flatMap(result=>result.status==="fulfilled"?result.value:[]).filter(item=>{const keyId=normalized(item.title.split(" · ")[0]);if(seen.has(keyId))return false;seen.add(keyId);return true}).slice(0,limit);
}

function trendsReady(){return process.env.GOOGLE_TRENDS_API_ENABLED==="true"&&Boolean(process.env.GOOGLE_TRENDS_API_KEY)}
export const googleTrendsSource:ResearchSource={
  platform:"google_trends",
  health(){return trendsReady()?{platform:"google_trends",status:"unavailable",reason:"Approved credentials need endpoint verification"}:{platform:"google_trends",status:"pending_approval",reason:"Alpha access pending · wiring ready"}},
  async search(){return[]},
};

async function redditToken(){
  const id=process.env.REDDIT_CLIENT_ID,secret=process.env.REDDIT_CLIENT_SECRET;if(!id||!secret)return null;
  const response=await fetch("https://www.reddit.com/api/v1/access_token",{method:"POST",headers:{Authorization:`Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,"Content-Type":"application/x-www-form-urlencoded","User-Agent":process.env.REDDIT_USER_AGENT||"CreatorCrew/1.0 trend-research"},body:"grant_type=client_credentials",cache:"no-store",signal:AbortSignal.timeout(10_000)});
  if(!response.ok)return null;const payload=await response.json() as {access_token?:string};return payload.access_token??null;
}
export const redditSource:ResearchSource={
  platform:"reddit",
  health(){return process.env.REDDIT_CLIENT_ID&&process.env.REDDIT_CLIENT_SECRET?{platform:"reddit",status:"available",reason:"Public community questions"}:{platform:"reddit",status:"pending_approval",reason:"Developer registration pending · wiring ready"}},
  async search({dna,limit}:ResearchContext){
    const token=await redditToken();if(!token)return[];
    const queries=buildDiscoveryPlan(dna).questionQueries;
    const found=new Map<string,SourceEvidence>();
    for(const query of queries){
      if(found.size>=limit)break;
      try{
        const url=new URL("https://oauth.reddit.com/search");url.search=new URLSearchParams({q:query,sort:"relevance",t:"month",type:"link",limit:String(Math.min(25,limit)),restrict_sr:"false"}).toString();
        const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,"User-Agent":process.env.REDDIT_USER_AGENT||"CreatorCrew/1.0 trend-research"},cache:"no-store",signal:AbortSignal.timeout(12_000)});if(!response.ok)continue;
        const payload=await response.json() as {data?:{children?:Array<{data?:Record<string,unknown>}>}};
        for(const child of payload.data?.children??[]){const item=child.data??{};const permalink=typeof item.permalink==="string"?item.permalink:null,title=typeof item.title==="string"?item.title:null;if(!permalink||!title)continue;const id=typeof item.id==="string"?item.id:permalink;if(found.has(id))continue;found.set(id,{id:randomUUID(),platform:"reddit",url:`https://www.reddit.com${permalink}`,title:compact(title,240),capturedAt:typeof item.created_utc==="number"?new Date(item.created_utc*1000).toISOString():new Date().toISOString(),status:"live",signalType:"community_question",excerpt:[typeof item.subreddit_name_prefixed==="string"?item.subreddit_name_prefixed:null,typeof item.score==="number"?`${item.score} score`:null,typeof item.num_comments==="number"?`${item.num_comments} comments`:null,`Matched: ${query}`].filter(Boolean).join(" · ")});if(found.size>=limit)break}
      }catch{}
    }
    return[...found.values()].slice(0,limit);
  },
};
