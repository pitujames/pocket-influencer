import {discoveryPlatform,discoveryVideoUrl} from "./niche-discovery";

export function originalPostLinks(text:string,limit=24){
 const links=new Map<string,{url:string;platform:NonNullable<ReturnType<typeof discoveryPlatform>>}>();
 for(const match of text.matchAll(/https:\/\/[^\s<>\[\]"']+/g)){
  const url=discoveryVideoUrl(match[0].replace(/[).,;!?]+$/,"")),platform=url?discoveryPlatform(url):null;
  if(url&&platform)links.set(url,{url,platform});
 }
 return [...links.values()].slice(0,limit);
}
export const directionKey=(text:string)=>text.normalize("NFKC").toLocaleLowerCase().replace(/https:\/\/\S+/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
export type CreativeDirection={index:number;title:string;text:string;hook:string;payoff:string;filming:string;fit:string;game:string;escalation:string;shareValue:string;links:ReturnType<typeof originalPostLinks>};
const field=(text:string,label:string)=>text.match(new RegExp(`(?:^|\\n)\\s*(?:[-*]\\s*)?(?:\\*\\*)?${label}(?:\\*\\*)?\\s*[:：—-]\\s*(.*?)(?=\\n\\s*(?:[-*]\\s*)?(?:\\*\\*)?[A-Z][A-Za-z /&-]{1,35}(?:\\*\\*)?\\s*[:：—-]|\\n#{1,3}\\s|$)`,"is"))?.[1]?.trim().replace(/^\*\*\s*/,"")??"";
/** Readable legacy answers remain usable; links are never manufactured. */
export function creativeDirections(answer:string):CreativeDirection[]{
 const candidates=[...answer.matchAll(/^(?:#{2,4}\s+|\*\*)?(?:(?:Idea|Direction|Reference|Option)\s*)?(\d{1,2})[.)：:]\s*(.+?)(?:\*\*)?\s*$/gim)].filter(match=>Number(match[1])>=1&&Number(match[1])<=12);
 const explicit=candidates.filter(match=>/^(?:#{2,4}\s|\*\*|(?:Idea|Direction|Reference|Option)\s)/i.test(match[0]));
 const lines=explicit.length?explicit:candidates;
 if(!lines.length)return [];
 const seen=new Set<string>(),confirm=answer.match(/^##\s+(?:Confirm|Limitations)\s*$([\s\S]*)/im)?.[1]?.trim()??"";
 return lines.flatMap((match,index)=>{
  const title=match[2].replace(/^\*\*|\*\*$/g,"").trim(),key=directionKey(title);if(!key||seen.has(key))return [];seen.add(key);
  const body=answer.slice(match.index,lines[index+1]?.index??answer.length).split(/^##\s+(?:Confirm|Limitations)\s*$/im)[0].trim();
  const text=`${body}${confirm?`\n\n## Confirm\n${confirm}`:""}`;
  return [{index,title,text,hook:field(body,"Hook"),payoff:field(body,"Payoff"),filming:field(body,"Filming"),fit:field(body,"(?:Channel fit|Fit|Adaptation)"),game:field(body,"Game"),escalation:field(body,"Escalation"),shareValue:field(body,"Share value"),links:originalPostLinks(body)}];
 });
}
export type PreviousDirections={draftId:string;titles:string[];links:string[]};
export function repeatedDirectionTitles(text:string,previous?:PreviousDirections[]){
 const existing=new Set((previous??[]).flatMap(row=>row.titles.map(directionKey)));
 return creativeDirections(text).filter(row=>existing.has(directionKey(row.title))).map(row=>row.title);
}
export function suppliedReferenceLinks(value:unknown){
 const text=JSON.stringify(value??[]);return originalPostLinks(text.replace(/\\"/g,'"'));
}
