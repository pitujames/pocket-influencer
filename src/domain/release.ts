import {z} from "zod";
import {CONTENT_PLATFORMS} from "./platforms";

const handle=z.string().trim().regex(/^[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/, "Enter an exact handle without @, spaces or a URL.");
export const peopleSchema=z.object({mentions:z.array(handle).max(10),tags:z.array(handle).max(10),collaborators:z.array(handle).max(5),confirmed:z.boolean()}).superRefine((value,ctx)=>{
  if((value.mentions.length||value.tags.length||value.collaborators.length)&&!value.confirmed)ctx.addIssue({code:"custom",message:"Confirm these are the correct people before approving."});
  for(const key of ["mentions","tags","collaborators"] as const)if(new Set(value[key].map(s=>s.toLowerCase())).size!==value[key].length)ctx.addIssue({code:"custom",path:[key],message:"Each handle should appear once."});
});
export type People=z.infer<typeof peopleSchema>;
export const storySchema=z.object({mode:z.enum(["off","manual","automatic"]),headline:z.string().trim().min(3).max(140),message:z.string().trim().min(3).max(240),brand:z.string().trim().min(1).max(80),linkSticker:z.boolean(),assetPathname:z.string().max(500).optional()});
export const releaseApprovalSchema=z.object({
  projectId:z.string().uuid(),sourceId:z.string().uuid(),videoId:z.string().uuid(),copyId:z.string().uuid().nullable(),expectedReleaseId:z.string().uuid().nullable(),
  mediaRevision:z.number().int().nonnegative().optional(),
  destinations:z.array(z.object({platform:z.enum(CONTENT_PLATFORMS),story:storySchema,requestedLinks:z.boolean()})).min(1).max(6),
}).superRefine((value,ctx)=>{if(new Set(value.destinations.map(d=>d.platform)).size!==value.destinations.length)ctx.addIssue({code:"custom",message:"Choose each destination once."});});
export type ReleaseDestination=z.infer<typeof releaseApprovalSchema>["destinations"][number];
export function initialReleasePlatforms(platforms:string[],saved:string[]|null,connections?:Array<{platform:string;status:string}>){
  if(saved)return platforms.filter(platform=>saved.includes(platform));
  return platforms.filter(platform=>platform!=="snapchat"&&(!connections||connections.some(item=>item.platform===platform&&item.status==="connected")));
}
export type DeliveryStatus="queued"|"processing"|"confirmed"|"failed"|"needs_review"|"manual_action_required";
export function releaseCapabilities(platform:string,options:{connected?:boolean;instagramBusiness?:boolean;storyPublishingEnabled?:boolean;messagingEnabled?:boolean}={}){
  return {
    personTags:platform==="instagram"&&Boolean(options.connected),
    collaborators:false,
    automaticStory:Boolean(options.connected&&options.storyPublishingEnabled&&(platform==="facebook"||(platform==="instagram"&&options.instagramBusiness))),
    requestedDM:platform==="instagram"&&Boolean(options.connected&&options.messagingEnabled),
    linkSticker:false,
  };
}
export function storyDisposition(destination:ReleaseDestination,capabilities:ReturnType<typeof releaseCapabilities>):DeliveryStatus|null{
  if(destination.story.mode==="off")return null;
  if(destination.story.mode==="manual"||destination.story.linkSticker||!capabilities.automaticStory)return "manual_action_required";
  return "queued";
}
export function exactLinkRequest(text:string){return /^(?:(?:please|pls|plz) )?(?:(?:video|episode|reel|post)(?: ka)? )?link(?: (?:please|pls|plz|do|bhejo|share karo))?[?!.\s]*$/iu.test(text.normalize("NFKC").trim());}
export function messagingEligibility(input:{requested:boolean;receivedAt:number;now:number;ownSender:boolean;permission:boolean;optedIn:boolean}){
  if(!input.optedIn)return "Requested-link replies are not approved for this release.";
  if(!input.permission)return "Reconnect Instagram with messaging permission.";
  if(input.ownSender)return "Own-account messages are skipped.";
  if(!input.requested)return "This message stays in manual review.";
  if(!Number.isFinite(input.receivedAt)||input.receivedAt>input.now+60_000||input.now-input.receivedAt>=24*60*60*1000)return "The standard messaging window has expired or its timestamp is invalid.";
  return null;
}
export function deliveryCanRun(status:string){return status==="queued";}
export function sanitizeDeliveryError(error:unknown){
  const message=error instanceof Error?error.message:"Delivery failed";
  return message.replace(/https?:\/\/\S+/gi,"[URL removed]")
    .replace(/\b(?:Bearer|Basic)\s+[^\s,}"']+/gi,"[credential removed]")
    .replace(/(?:access_token|authorization|client_secret|refresh_token|api_key|password)[\s"':=]+[^\s,}"']+/gi,"[credential removed]")
    .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|AIza[A-Za-z0-9_-]{20,}|vercel_blob_rw_[A-Za-z0-9_-]+)\b/g,"[credential removed]").slice(0,240);
}
