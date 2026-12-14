import{createHmac,timingSafeEqual}from"node:crypto";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function commentSchedulerKey(channelId:string,nonce:string,secret:string){
 if(!uuid.test(channelId)||!uuid.test(nonce)||secret.length<32)throw new Error("Comment scheduler unavailable.");
 const body=`cc_comments_v1.${channelId}.${nonce}`;return`${body}.${createHmac("sha256",secret).update(body).digest("base64url")}`;
}
export function parseCommentSchedulerKey(header:string|null,secret:string|undefined){
 if(!header||!secret||secret.length<32||header.length>250)return null;
 const match=/^Bearer cc_comments_v1\.([0-9a-f-]{36})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/i.exec(header);if(!match||!uuid.test(match[1])||!uuid.test(match[2]))return null;
 const expected=Buffer.from(`Bearer ${commentSchedulerKey(match[1],match[2],secret)}`),actual=Buffer.from(header);
 return expected.length===actual.length&&timingSafeEqual(expected,actual)?{channelId:match[1],nonce:match[2]}:null;
}
export const commentHeartbeatKey=(channelId:string)=>`creator-comments-heartbeat:${channelId}`;
