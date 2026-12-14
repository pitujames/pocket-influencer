import {z} from "zod";

export function approvedMapsUrl(value:string){
 try{
  if(/[\u0000-\u0020\u007f]/.test(value))return false;
  const url=new URL(value);
  if(url.protocol!=="https:"||url.username||url.password||url.port)return false;
  // Google venue shares also use this opaque short-link host. Do not resolve
  // redirects server-side: the creator confirms the actual public destination.
  if(url.hostname==="share.google")return /^\/[A-Za-z0-9_-]{6,160}$/.test(url.pathname)&&!url.search&&!url.hash;
  if(url.hostname==="maps.app.goo.gl")return url.pathname.length>1;
  if(url.hostname==="maps.google.com")return true;
  if(url.hostname==="goo.gl")return url.pathname.startsWith("/maps/");
  return ["google.com","www.google.com","google.co.in","www.google.co.in"].includes(url.hostname)&&/^\/maps(?:\/|$)/.test(url.pathname);
 }catch{return false;}
}

const venue=z.string().trim().min(3).max(120).refine(value=>!/[\r\n\u0000-\u001f]|https?:|www\./i.test(value),"Use a public venue name, not a link or instructions.");
const maps=z.string().trim().max(450).refine(approvedMapsUrl,"Use an HTTPS Google Maps or share.google public venue link.");
export const videoReplyContextSchema=z.object({sourceId:z.string().uuid(),videoArtifactId:z.string().uuid(),venueName:venue,mapsUrl:maps,enabled:z.literal(true),confirmed:z.literal(true)});
export type VideoReplyContext=z.infer<typeof videoReplyContextSchema>;
export const videoReplyInputSchema=z.discriminatedUnion("enabled",[
 z.object({projectId:z.string().uuid(),enabled:z.literal(false)}),
 z.object({projectId:z.string().uuid(),enabled:z.literal(true),venueName:venue,mapsUrl:maps,confirmed:z.literal(true)}),
]);

/** Intentionally narrow: compound requests, claims and instructions remain human-reviewed. */
export function isLocationOnlyQuestion(body:string){
 const text=body.normalize("NFKC").trim().toLowerCase().replace(/[?？!.,।]+$/gu,"").trim().replace(/\s+/g," ");
 return /^(?:(?:please|pls|plz) )?(?:(?:loc|location)(?: (?:please|pls|plz|link))?|(?:google )?maps?(?: link)?|address(?: please)?|where is (?:this|this place)|(?:ye |yeh |iski |iska )?(?:location|jagah|place) (?:kaha|kahan|kidhar)(?: (?:hai|he))?|(?:kaha|kahan|kidhar)(?: (?:hai|he))?|लोकेशन|लोकेशन लिंक|पता|कहाँ है|कहां है)(?: (?:please|pls|plz))?$/u.test(text);
}

export function approvedLocationReply(body:string,context:VideoReplyContext|null){
 if(!context||!videoReplyContextSchema.safeParse(context).success||!isLocationOnlyQuestion(body))return null;
 return `📍 ${context.venueName}\nGoogle Maps: ${context.mapsUrl}`;
}

export function contextMatchesVideo(context:VideoReplyContext,sourceId?:string,videoId?:string){
 return context.sourceId===sourceId&&context.videoArtifactId===videoId;
}
