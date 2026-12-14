import {z} from "zod";
import {replyPlatforms,type ReplyPlatform} from "./reply-status";

export function publicReplyLink(value:string){
 try{const url=new URL(value);const host=url.hostname.toLowerCase();if([...url.searchParams.keys()].some(key=>/^(?:access_token|id_token|api_key|password|auth|authorization|signature|sig|x-amz-signature|x-goog-credential)$/i.test(key))||/(?:access_token|id_token|api_key|password)=/i.test(url.hash))return false;return !/[\u0000-\u0020\u007f]/.test(value)&&url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&host.includes(".")&&!host.endsWith(".local")&&!host.endsWith(".localhost")&&!host.endsWith(".internal")&&!/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[|0\.)/.test(host)&&!/^\d+(?:\.\d+)*$/.test(host);}catch{return false;}
}
export const commentsSettingsSchema=z.object({
 platforms:z.array(z.enum(replyPlatforms)).min(1,"Choose at least one platform.").max(4).refine(items=>new Set(items).size===items.length,"Choose each platform once."),
 replyType:z.enum(["thanks","link","both","drafts"]),
 duration:z.enum(["1","7","30","until_paused"]),
 linkUrl:z.string().trim().max(450).default(""),
 keywords:z.array(z.string().trim().min(1).max(24).regex(/^[\p{L}\p{N}_-]+$/u,"Use one short keyword, such as LINK or LOC.")).max(8).default([]),
 includeExisting:z.boolean().default(false),
 existingWindow:z.enum(["7","all"]).optional(),
}).superRefine((value,ctx)=>{if(value.replyType==="link"||value.replyType==="both"){if(!publicReplyLink(value.linkUrl))ctx.addIssue({code:"custom",path:["linkUrl"],message:"Add a public HTTPS link without login details."});if(!value.keywords.length)ctx.addIssue({code:"custom",path:["keywords"],message:"Add a keyword people will request, such as LINK or LOC."});}});
export type CommentsSettings=z.infer<typeof commentsSettingsSchema>;
export const defaultCommentsSettings:CommentsSettings={platforms:[...replyPlatforms],replyType:"thanks",duration:"7",linkUrl:"",keywords:["LINK"],includeExisting:false,existingWindow:"7"};
export function readCommentsSettings(input:Record<string,unknown>){const parsed=commentsSettingsSchema.safeParse(input.commentSettings);return parsed.success?parsed.data:null;}
export function replyPolicyActive(input:Record<string,unknown>,now=Date.now()){
 if(input.expiresAt===undefined||input.expiresAt===null)return true;
 const time=typeof input.expiresAt==="string"?Date.parse(input.expiresAt):NaN;
 return Number.isFinite(time)&&time>now;
}
export function replyPolicyPlatform(input:Record<string,unknown>,platform:string){const config=readCommentsSettings(input);if(input.commentSettings&&!config)return false;return !config||config.platforms.includes(platform as ReplyPlatform);}
export function campaignRequestedLink(body:string,input:Record<string,unknown>){
 const config=readCommentsSettings(input);if(!config||!["link","both"].includes(config.replyType))return null;
 const text=body.normalize("NFKC").trim().toLocaleLowerCase().replace(/[?？!.,।]+$/gu,"").trim();
 return config.keywords.some(word=>word.normalize("NFKC").toLocaleLowerCase()===text)?`Yeh raha link: ${config.linkUrl}`:null;
}
export function configuredLegacyLinks(input:Record<string,unknown>){return input.commentSettings===undefined;}
export function commentsEndTime(settings:CommentsSettings,now=new Date()){return settings.duration==="until_paused"?null:new Date(now.getTime()+Number(settings.duration)*86400000).toISOString();}
export function commentsStatus(status:string,input:Record<string,unknown>,now=Date.now()){return status==="expired"||status==="enabled"&&!replyPolicyActive(input,now)?"ended":status==="enabled"?"on":readCommentsSettings(input)?.replyType==="drafts"?"drafts":"off";}
export function settingsPreview(settings:CommentsSettings){return{automatic:settings.replyType!=="drafts",thanks:["thanks","both"].includes(settings.replyType),link:["link","both"].includes(settings.replyType)?`Yeh raha link: ${settings.linkUrl}`:null,keywords:settings.keywords,ends:settings.duration==="until_paused"?"Until you pause it":`After ${settings.duration} day${settings.duration==="1"?"":"s"}`};}



export function commentsStartTime(settings:CommentsSettings,now=new Date()){return settings.includeExisting?(settings.existingWindow==="all"?new Date(0):new Date(now.getTime()-7*86400000)):now;}
