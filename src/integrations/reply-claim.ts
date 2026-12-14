import "server-only";
import {and,eq} from "drizzle-orm";
import {db} from "@/db/client";
import {channels,jobs,projects} from "@/db/schema";
import {replyPolicyActive,replyPolicyPlatform} from "@/domain/comments-only";
export async function claimReply(commentId:string,userId:string,projectId:string,policy?:{policyId:string;version:unknown;platform:string}) {
 async function insert(client:typeof db){const[claim]=await client.insert(jobs).values({projectId,type:"post_reply",status:"sending",idempotencyKey:`reply:${commentId}`,input:{commentId,userId,...(policy?{policyId:policy.policyId,rulesVersion:policy.version}: {})}}).onConflictDoUpdate({target:jobs.idempotencyKey,set:{status:"sending",updatedAt:new Date()},setWhere:eq(jobs.status,"failed")}).returning({id:jobs.id});return claim?.id??null;}
 if(!policy)return insert(db);
 return db.transaction(async tx=>{const[owned]=await tx.select({id:projects.id}).from(projects).innerJoin(channels,and(eq(channels.id,projects.channelId),eq(channels.userId,userId))).where(eq(projects.id,projectId)).for("update");if(!owned)return null;const[current]=await tx.select().from(jobs).where(and(eq(jobs.id,policy.policyId),eq(jobs.projectId,projectId),eq(jobs.type,"auto_reply_policy"))).limit(1);if(current?.status!=="enabled"||current.input.rulesVersion!==policy.version||!replyPolicyActive(current.input)||!replyPolicyPlatform(current.input,policy.platform))return null;return insert(tx as unknown as typeof db);});
}
