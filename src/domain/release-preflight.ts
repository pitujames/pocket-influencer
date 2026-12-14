import {z} from "zod";
export const releasePreflightSchema=z.object({checkedAt:z.string().datetime(),identityMatches:z.boolean(),businessAccount:z.boolean(),publishingPermission:z.boolean(),messagingPermission:z.boolean(),messagesSubscription:z.enum(["confirmed","not_found","unavailable"])});
export type ReleasePreflight=z.infer<typeof releasePreflightSchema>;
export function readReleasePreflight(value:unknown){const result=releasePreflightSchema.safeParse(value);return result.success?result.data:null;}
