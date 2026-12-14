import type {TimingSample} from "./channel-intelligence";
export type HealthPost={id:string;externalPostId:string|null;projectId:string;platform:string;title:string;url:string|null;publishedAt:string|null};
export type HealthTone="good"|"bad"|"steady"|"unknown";
type Comparison={tone:HealthTone;label:string;change:number|null;baseline:number|null;count:number;reason:string};
const DAY=86_400_000;
const metric=(sample:TimingSample|undefined,key:string)=>{const value=sample?.metrics[key];return typeof value==="number"&&Number.isFinite(value)&&value>=0?value:null;};
const median=(values:number[])=>{const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return sorted.length?sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2:null;};
const identity=(post:{id?:string;publicationId?:string;externalPostId:string|null})=>post.externalPostId||post.id||post.publicationId!;
const verified=(sample:TimingSample,platform:string,now:number)=>sample.platform===platform&&new RegExp(`^verified:${platform}(?:;|$)`).test(sample.sourceStatus)&&Number.isFinite(Date.parse(sample.capturedAt))&&Date.parse(sample.capturedAt)<=now&&Boolean(sample.publishedAt)&&Date.parse(sample.publishedAt!)<=Date.parse(sample.capturedAt);
function format(sample:TimingSample,post?:HealthPost){const duration=metric(sample,"durationSeconds"),vertical=metric(sample,"verticalVideo");if(duration&&vertical!==null)return `${vertical===1?"vertical":"horizontal"}:${duration<=30?30:duration<=60?60:duration<=180?180:"long"}`;if(post?.url&&/\/reels?\//i.test(post.url))return "reel";return null;}
const durationFits=(a:TimingSample,b:TimingSample)=>{const x=metric(a,"durationSeconds"),y=metric(b,"durationSeconds");return x===null||y===null||y>=x*.75&&y<=x*1.25;};
const empty=(reason:string):Comparison=>({tone:"unknown",label:"Not enough comparable results",change:null,baseline:null,count:0,reason});
function result(current:number,baseline:number,count:number,up:string,down:string):Comparison{if(baseline<=0)return empty("Earlier videos have no measurable view baseline yet.");const change=(current/baseline-1)*100;return {tone:change>=20?"good":change<=-20?"bad":"steady",label:change>=20?up:change<=-20?down:"Similar to your usual results",change:Math.round(change),baseline:Math.round(baseline),count,reason:"Compared on this platform at a similar time after posting. This describes performance, not its cause."};}
/** Saved provider evidence only. Never pool platforms, count duplicate uploads twice or turn missing data into failure. */
export function channelPerformance(posts:HealthPost[],samples:TimingSample[],platform:string,now=Date.now()){
 const own=posts.filter(post=>post.platform===platform).sort((a,b)=>(Date.parse(b.publishedAt??"")||0)-(Date.parse(a.publishedAt??"")||0));
 const valid=samples.filter(row=>verified(row,platform,now)&&own.some(post=>post.id===row.publicationId||Boolean(post.externalPostId&&post.externalPostId===row.externalPostId))).sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));
 const selected=own[0],matches=(row:TimingSample,post:HealthPost)=>row.publicationId===post.id||Boolean(post.externalPostId&&post.externalPostId===row.externalPostId),latest=selected?valid.find(row=>matches(row,selected)):undefined;
 const age=latest?(Date.parse(latest.capturedAt)-Date.parse(latest.publishedAt!))/DAY:null,stale=latest?now-Date.parse(latest.capturedAt)>DAY:true;
 let comparison=empty("We need three earlier videos of a comparable format, measured at a similar age.");let peers:TimingSample[]=[];
 if(latest&&selected&&metric(latest,"views")!==null){
  const seen=new Set<string>([identity(selected)]),ageMs=Date.parse(latest.capturedAt)-Date.parse(latest.publishedAt!),kind=format(latest,selected);
  for(const post of own){if(seen.has(identity(post))||!post.publishedAt||!selected.publishedAt||Date.parse(post.publishedAt)>=Date.parse(selected.publishedAt)||now-Date.parse(post.publishedAt)>90*DAY)continue;seen.add(identity(post));
   const candidates=valid.filter(row=>matches(row,post)&&metric(row,"views")!==null&&kind!==null&&format(row,post)===kind&&durationFits(latest,row)&&Math.abs(Date.parse(row.capturedAt)-Date.parse(row.publishedAt!)-ageMs)<=Math.max(2*3_600_000,ageMs*.2));
   candidates.sort((a,b)=>Math.abs(Date.parse(a.capturedAt)-Date.parse(a.publishedAt!)-ageMs)-Math.abs(Date.parse(b.capturedAt)-Date.parse(b.publishedAt!)-ageMs));if(candidates[0])peers.push(candidates[0]);if(peers.length===10)break;
  }
  if(stale)comparison=empty("Refresh this video's results before judging its performance.");
  else if(age!<1)comparison={...empty("Give this video its first 24 hours before judging the result."),label:"Early results · still settling"};
  else if(peers.length>=3)comparison=result(metric(latest,"views")!,median(peers.map(row=>metric(row,"views")!))!,peers.length,"Above your usual views","Below your usual views");
 }
 const groups=new Map<string,TimingSample[]>(),seen=new Set<string>();
 for(const post of own){if(seen.has(identity(post)))continue;seen.add(identity(post));if(!post.publishedAt||now-Date.parse(post.publishedAt)>90*DAY)continue;const candidates=valid.filter(row=>matches(row,post)&&metric(row,"views")!==null&&Math.abs(Date.parse(row.capturedAt)-Date.parse(row.publishedAt!)-DAY)<=2*3_600_000).sort((a,b)=>Math.abs(Date.parse(a.capturedAt)-Date.parse(a.publishedAt!)-DAY)-Math.abs(Date.parse(b.capturedAt)-Date.parse(b.publishedAt!)-DAY));const row=candidates[0],kind=row?format(row,post):null;if(row&&kind)groups.set(kind,[...(groups.get(kind)??[]),row]);}
 // Judge the latest video's format, never a convenient unrelated cohort.
 const cohort=latest&&selected?(groups.get(format(latest,selected)??"")??[]).filter(row=>durationFits(latest,row)):[];
 let growth=empty("We need six recent videos of this format with first-day results: three recent versus three earlier.");
 if(cohort.length>=6&&!stale){const recent=median(cohort.slice(0,3).map(row=>metric(row,"views")!))!,prior=median(cohort.slice(3,6).map(row=>metric(row,"views")!))!;growth=result(recent,prior,6,"Recent video reach is growing","Recent video reach is falling");growth.reason="Median first-day views: latest three versus previous three videos of this format. This is video reach, not follower growth.";}
 const observations:string[]=[],possible:string[]=[];let next="Test one clearer opening on your next comparable video, then compare its first-day results.";
 if(latest&&peers.length>=3&&!stale&&age!>=1){const watch=metric(latest,"averageViewDurationSeconds"),watchPeers=peers.map(row=>metric(row,"averageViewDurationSeconds")).filter((value):value is number=>value!==null),baseWatch=watchPeers.length>=3?median(watchPeers):null;
  if(watch!==null&&baseWatch!==null&&baseWatch>0){observations.push(`Average watch: ${watch.toFixed(1)}s; earlier comparable videos: ${baseWatch.toFixed(1)}s.`);if(watch<baseWatch*.85){possible.push("Lower watch time may be one factor. Views alone cannot establish the reason.");next="Show the challenge or useful result in the first frame; trim repeated setup and compare watch time next time.";}else if(watch>baseWatch*1.15)possible.push("Longer viewing may be helping; the effect is not proven by this comparison.");}
  const views=metric(latest,"views");if(views&&views>0){const shares=metric(latest,"shares"),rates=peers.flatMap(row=>{const v=metric(row,"views"),s=metric(row,"shares");return v&&s!==null?[s/v*1000]:[];});if(shares!==null&&rates.length>=3)observations.push(`Shares per 1,000 views: ${(shares/views*1000).toFixed(1)}; earlier comparable videos: ${median(rates)!.toFixed(1)}.`);}
 }
 if(!observations.length)observations.push(latest?"Available counts are shown below. They do not explain why the video reached people.":"No confirmed results have been saved for this video yet.");
 if(!possible.length)possible.push("The exact cause is unknown. Topic, opening, audience fit and distribution can all differ.");
 return {growth,comparison,observations:observations.slice(0,3),possible:possible.slice(0,2),next,latestCapturedAt:latest?.capturedAt??null,latestMetrics:latest?.metrics??{},stale,following:"Follower/subscriber growth is not measured by this video comparison."};
}
export type ChannelPerformance=ReturnType<typeof channelPerformance>;
