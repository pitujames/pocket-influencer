import type {Platform} from "./platforms";
const hosts:Partial<Record<Platform,string[]>>={youtube:["www.youtube.com","youtube.com","youtu.be"],instagram:["www.instagram.com","instagram.com"],facebook:["www.facebook.com","facebook.com"],threads:["www.threads.com","threads.com","www.threads.net","threads.net"],pinterest:["www.pinterest.com","pinterest.com"]};
/** Only provider-confirmed public permalinks, never arbitrary creator/comment links. */
export function confirmedPostUrl(platform:string,value:string|null|undefined){
 try{const url=new URL(value??"");return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&hosts[platform as Platform]?.includes(url.hostname)&&url.pathname.length>1?url.href:null;}catch{return null;}
}
export function requestedEpisodeLink(body:string,platform:string,url:string|null|undefined){
 const text=body.normalize("NFKC").trim().toLowerCase().replace(/[?？!.,।]+$/gu,"").replace(/\s+/g," ");
 if(!/^(?:(?:please|pls|plz) )?(?:(?:video|episode|reel|post)(?: ka)? )?link(?: (?:please|pls|plz|do|bhejo|share karo))?$/u.test(text))return null;
 const safe=confirmedPostUrl(platform,url);
 return safe?`Yeh raha is episode ka link: ${safe}`:null;
}
export const replyFingerprint=(text:string)=>text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
