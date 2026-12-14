import { z } from "zod";

export const replyPlatforms = ["youtube", "instagram", "facebook", "threads"] as const;
export type ReplyPlatform = typeof replyPlatforms[number];
const checkSchema = z.object({ message:z.string().max(600), checkedAt:z.string().datetime(), received:z.number().int().nonnegative().optional(), eligible:z.number().int().nonnegative().optional(), confirmed:z.number().int().nonnegative().optional(), fetched:z.boolean().optional(), scanned:z.number().int().nonnegative().optional(), matched:z.number().int().nonnegative().optional(), skipped:z.number().int().nonnegative().optional(), held:z.number().int().nonnegative().optional(), deferred:z.number().int().nonnegative().optional(), failed:z.number().int().nonnegative().optional(), uncertain:z.number().int().nonnegative().optional(), latestCommentAt:z.string().datetime().nullable().optional(), outcome:z.enum(["checked","failed","needs_review"]).optional() });
export type ReplyCheck = z.infer<typeof checkSchema>;
export function parseReplyChecks(value:unknown):Partial<Record<ReplyPlatform,ReplyCheck>> {
 const record=value&&typeof value==="object"?value as Record<string,unknown>:{};
 return Object.fromEntries(replyPlatforms.flatMap(platform=>{const parsed=checkSchema.safeParse(record[platform]);return parsed.success?[[platform,parsed.data]]:[];}));
}

export function excludeAutoReply(item:{body:string;authorName:string;authorId?:string;postedAt?:Date},context:{platform:string;enabledAt:number;ownId?:string;ownName?:string}) {
 if(context.platform==="youtube"||context.platform==="facebook") {
  if(!item.authorId||!context.ownId)return "identity unavailable";
  if(item.authorId===context.ownId)return "own-account comment";
 }else {
  if(!context.ownName||item.authorName==="Viewer")return "identity unavailable";
  if(item.authorName.toLowerCase().replace(/^@/,"")===context.ownName.toLowerCase().replace(/^@/,""))return "own-account comment";
 }
 if(!item.postedAt||!Number.isFinite(item.postedAt.getTime())||!Number.isFinite(context.enabledAt))return "comment time unavailable";
 if(item.postedAt.getTime()<context.enabledAt)return "older than auto-reply opt-in";
 if(!item.body.trim())return "comment text unavailable";
 return null;
}
