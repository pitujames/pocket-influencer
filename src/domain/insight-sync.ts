import {z} from "zod";
import {sanitizeDeliveryError} from "./release";
export const syncReportSchema=z.object({checkedAt:z.string().datetime(),platforms:z.array(z.object({platform:z.string(),status:z.enum(["confirmed","partial","failed","reconnect","unavailable"]),count:z.number().int().nonnegative().optional(),message:z.string().max(500)}))});
export type InsightSyncReport=z.infer<typeof syncReportSchema>;
export function readSyncReport(value:unknown){const result=syncReportSchema.safeParse(value);return result.success?result.data:null;}
export function insightAccessMessage(error:unknown):string{
 const message=sanitizeDeliveryError(error);
 if(/disabled comments|commentsDisabled/i.test(message))return "Comments are disabled for this YouTube video. Review its comment settings in YouTube Studio; CreatorCrew cannot import a disabled conversation.";
 if(/Unsupported get request|does not exist.{0,80}missing permissions/i.test(message))return "The platform cannot access this post. It may be deleted, belong to another account, or need renewed permissions. Check the original post and connected account before retrying.";
 return message.replace(/<[^>]*>/g,"");
}
