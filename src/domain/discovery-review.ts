import {publicOutlier,type DNAResearch,type ResearchVideo} from "./channel-intelligence";
import {foodChallengeReferenceType} from "@/research/query-plan";
export type ResearchFilters={mode:"recent"|"outlier";platform:string;query:string;size?:string;placeReferences?:boolean};
export function researchComparisons(research:DNAResearch){return [...new Map([...research.comparisons,...research.videos].map(video=>[video.id,video])).values()];}
export function researchVideoRows(research:DNAResearch|null|undefined,filters:ResearchFilters){
 if(!research||!["all","youtube"].includes(filters.platform))return[];
 const query=filters.query.trim().toLocaleLowerCase(),size=filters.size??"all";
 const rows=research.videos.filter(video=>(research.formatIntent!=="people_food_challenge"||foodChallengeReferenceType(video.title)===(filters.placeReferences?"place_reference":"format_candidate"))&&`${video.title} ${video.creator} ${video.query}`.toLocaleLowerCase().includes(query)&&
   (filters.mode!=="outlier"||size==="all"||(video.followers===null?"unknown":video.followers<100_000?"small":"big")===size));
 return filters.mode==="outlier"?rows.toSorted((a,b)=>{
   const comparisons=researchComparisons(research),left=publicOutlier(a,comparisons),right=publicOutlier(b,comparisons);
   return Number(right.supported)-Number(left.supported)||Number(right.multiple!==null)-Number(left.multiple!==null)||right.count-left.count||(right.multiple??0)-(left.multiple??0)||(b.views??-1)-(a.views??-1)||a.id.localeCompare(b.id);
 }):rows;
}
export function sourceReviewDate(video:ResearchVideo){return new Date(video.publishedAt).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});}
/** A metadata prefill, not an invented video review or original idea. */
export function sourceReviewFields(video:ResearchVideo){return{title:video.title.slice(0,160),url:`https://www.youtube.com/watch?v=${video.id}`,creator:video.creatorId,published:sourceReviewDate(video),views:video.views===null?"":String(video.views),followers:video.followers===null?"":String(video.followers)};}
