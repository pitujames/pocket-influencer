import {z} from "zod";
export const replyTestInputSchema=z.object({projectId:z.string().uuid(),platform:z.enum(["facebook","threads"]),confirmed:z.literal(true)});
export const replyTestJobSchema=z.object({userId:z.string().min(1),platform:z.enum(["facebook","threads"]),postId:z.string().min(1)});
export const REPLY_TEST_COMMENT="CreatorCrew automation test (owner-authorized): checking comment replies.";
export const REPLY_TEST_MESSAGE="CreatorCrew automation test reply: delivery check confirmed ✅";
export type ReplyDeliveryTest={platform:"facebook"|"threads";status:string;message?:string;postUrl?:string};

/** Facebook may return video-prefixed IDs while parent references use post-prefixed IDs. */
export function facebookTestReplyConfirmed(data:Record<string,unknown>,replyId:string,commentId:string,ownerId:string){
 const parent=data.parent as {id?:string;message?:string;from?:{id?:string}}|undefined;
 const suffix=(id:string)=>id.match(/^\d+_(\d+)$/)?.[1];
 const sameParent=parent?.id===commentId||Boolean(parent?.id&&suffix(parent.id)&&suffix(parent.id)===suffix(commentId));
 return data.id===replyId&&data.message===REPLY_TEST_MESSAGE&&(data.from as {id?:string}|undefined)?.id===ownerId&&sameParent&&parent?.message===REPLY_TEST_COMMENT&&parent.from?.id===ownerId;
}
