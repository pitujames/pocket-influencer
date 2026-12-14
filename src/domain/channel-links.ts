import {z} from "zod";
import {PLATFORMS,type Platform,PLATFORM_LABEL} from "./platforms";
import type {PlatformPackage} from "./contracts";
import {publishCaption,publishDescription} from "@/integrations/publish-caption";

export function officialProfileUrl(platform:Platform,value:string):string|null{
  try{
    const u=new URL(value),host=u.hostname.replace(/^www\./,"").toLowerCase(),path=u.pathname.replace(/\/$/,"");
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||u.search||value.length>300||path.includes("%"))return null;
    if(platform==="youtube"&&host==="youtube.com"&&/^\/(?:@[A-Za-z0-9_.-]{3,60}|channel\/UC[A-Za-z0-9_-]{22})$/.test(path))return `https://www.youtube.com${path}`;
    if(platform==="instagram"&&host==="instagram.com"&&/^\/[A-Za-z0-9_.]{1,30}$/.test(path)&&!/^\/(?:accounts|reel|reels|p|explore|direct|stories|about|legal|developer)$/i.test(path))return `https://www.instagram.com${path}`;
    if(platform==="threads"&&["threads.com","threads.net"].includes(host)&&/^\/@[A-Za-z0-9_.]{1,30}$/.test(path))return `https://www.threads.com${path}`;
    if(platform==="x"&&["x.com","twitter.com"].includes(host)&&/^\/[A-Za-z0-9_]{1,15}$/.test(path)&&!/^\/(?:home|i|intent|login|logout|settings|search|explore|notifications|messages|compose|tos|privacy)$/i.test(path))return `https://x.com${path}`;
    if(platform==="facebook"&&host==="facebook.com"&&/^\/[A-Za-z0-9._-]{3,100}$/.test(path)&&!/^\/(?:reel|watch|login|logout|settings|help|privacy|share|sharer.php|groups|events|marketplace)$/i.test(path))return `https://www.facebook.com${path}`;
    if(platform==="pinterest"&&host==="pinterest.com"&&/^\/[A-Za-z0-9_]{3,30}$/.test(path)&&!/^\/(?:pin|search|login|settings|ideas)$/i.test(path))return `https://www.pinterest.com${path}`;
    if(platform==="snapchat"&&host==="snapchat.com"&&/^\/add\/[A-Za-z0-9_.-]{3,30}$/.test(path))return `https://www.snapchat.com${path}`;
    return null;
  }catch{return null;}
}
export const channelLinksSchema=z.object({version:z.literal(1),links:z.array(z.object({platform:z.enum(PLATFORMS),url:z.string().trim().max(300)}).strict()).max(7),confirmed:z.literal(true)}).strict().superRefine((value,ctx)=>{
  if(new Set(value.links.map(link=>link.platform)).size!==value.links.length)ctx.addIssue({code:"custom",path:["links"],message:"Use one official profile per platform."});
  value.links.forEach((link,index)=>{if(!officialProfileUrl(link.platform,link.url))ctx.addIssue({code:"custom",path:["links",index,"url"],message:`Use a direct public ${PLATFORM_LABEL[link.platform]} profile URL, without tracking, redirects or sign-in links.`});});
}).transform(value=>({...value,links:value.links.map(link=>({...link,url:officialProfileUrl(link.platform,link.url)!}))}));
export type ChannelLinks=z.infer<typeof channelLinksSchema>;
export type SavedChannelLinks={id:string;savedAt:string;settings:ChannelLinks};
export const saveChannelLinksSchema=z.object({channelId:z.string().uuid(),expectedId:z.string().uuid().nullable(),requestId:z.string().uuid(),settings:channelLinksSchema}).strict();

/** Explicit draft operation only. Publishing adapters never fetch or append mutable channel settings. */
export function appendOfficialLinks(item:PlatformPackage,settings:ChannelLinks){
  const valid=channelLinksSchema.safeParse(settings);
  if(!valid.success)return {item,added:0,skipped:["Saved profile links need review."]};
  let next={...item};let added=0;const skipped:string[]=[];
  if(item.platform==="snapchat")return {item,added,skipped:["Snapchat uses a manual export; add profiles in the native app as supported."]};
  for(const link of valid.data.links){
    if(link.platform===item.platform)continue;
    const field=item.platform==="youtube"?"description":"caption";
    const text=next[field]||(field==="description"?next.caption:"");
    if(text.includes(link.url))continue;
    const proposed={...next,[field]:`${text}\n\n${PLATFORM_LABEL[link.platform]}: ${link.url}`};
    const output=item.platform==="youtube"?publishDescription(proposed):publishCaption(proposed);
    const tooLong=proposed.caption.length>2000||(proposed.description?.length??0)>4500
      ||item.platform==="youtube"&&publishCaption({...proposed,caption:proposed.description||proposed.caption}).length>5000
      ||item.platform==="threads"&&output.length>500||item.platform==="instagram"&&output.length>2200;
    if(tooLong){skipped.push(`${PLATFORM_LABEL[link.platform]} does not fit ${PLATFORM_LABEL[item.platform]}'s copy limit; shorten the draft or add it manually.`);continue;}
    next=proposed;added++;
  }
  return {item:next,added,skipped};
}
