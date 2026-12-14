import {parseReplyChecks,replyPlatforms,type ReplyCheck,type ReplyPlatform} from "./reply-status";
type Delivery={id:string;status:string;output:Record<string,unknown>|null;createdAt:Date;updatedAt:Date};
const time=(value:unknown)=>typeof value==="string"&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
export function replyActivity(output:Record<string,unknown>|null|undefined,deliveries:Delivery[],drafts=0,now=Date.now()){
 const checks=parseReplyChecks(output?.checks),byPlatform=Object.fromEntries(replyPlatforms.map(p=>[p,0])) as Record<ReplyPlatform,number>;
 let confirmed=0,confirmed24h=0,uncertain24h=0,failed24h=0;const seen=new Set<string>();
 for(const row of deliveries){if(seen.has(row.id))continue;seen.add(row.id);const at=time(row.output?.confirmedAt),platform=row.output?.platform;
  const receipt=replyPlatforms.includes(platform as ReplyPlatform)&&row.status==="completed"&&typeof row.output?.replyId==="string"&&Boolean(row.output.replyId.trim())&&at!==null&&at<=now+10_000;
  if(receipt){confirmed++;if(replyPlatforms.includes(platform as ReplyPlatform))byPlatform[platform as ReplyPlatform]++;if(at!==null&&at>=now-86_400_000)confirmed24h++;}
  if(row.updatedAt.getTime()>=now-86_400_000&&row.updatedAt.getTime()<=now+10_000){if(["needs_review","sending","processing"].includes(row.status))uncertain24h++;if(row.status==="failed")failed24h++;}
 }
 const history=Array.isArray(output?.history)?output.history.flatMap(value=>{if(!value||typeof value!=="object")return[];const item=value as Record<string,unknown>;if(!replyPlatforms.includes(item.platform as ReplyPlatform))return[];const parsed=parseReplyChecks({[item.platform as string]:item});return parsed[item.platform as ReplyPlatform]?[{platform:item.platform as ReplyPlatform,...parsed[item.platform as ReplyPlatform]!}]:[];}).slice(0,8):[];
 return {checks,history,confirmed,confirmed24h,uncertain24h,failed24h,drafts,byPlatform};
}
export type ReplyActivity=ReturnType<typeof replyActivity>;
export function appendReplyCheck(output:Record<string,unknown>|null|undefined,platform:ReplyPlatform|undefined,check:ReplyCheck){
 const checks=parseReplyChecks(output?.checks);if(platform)checks[platform]=check;
 const previous=replyActivity(output,[]).history;
 return {message:check.message,checkedAt:check.checkedAt,checks,history:platform?[{platform,...check},...previous].slice(0,8):previous};
}
