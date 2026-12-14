import{simpleThanksReply}from"./simple-thanks";
// Private-message eligibility deliberately keeps its original narrow approval.
// Broadening public reactions must never silently expand private DM recipients.
const privateWords=new Set("nice mast video bro lovely love loved it amazing awesome super superb great tasty yummy delicious wow best fantastic good so very beautiful ekdum bahut accha achha sahi jhakaas badiya sundar zabardast solid".split(" "));
function originalPrivateAppreciation(body:string){
 if(!body.trim()||body.length>120||/[0-9?？:@/\\]/u.test(body))return false;
 const normalized=body.normalize("NFKC").replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu," ").toLowerCase().replace(/[!.,\s]+/g," ").trim();
 return normalized?normalized.split(/\s+/).every(word=>privateWords.has(word)):/^[\s!.,❤️🩶🥰🙌🔥👏👍💯😍😋🤤✨\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]+$/u.test(body);
}
export const COMMENT_THANKS_LIMIT=50;
export function commentThanksMessage(channelName:string){return `Support ke liye thank you! 🩶 Main naya food creator hoon—content pasand aaye toh ${channelName.trim().slice(0,100)} ko follow kar sakte ho.`;}
export const COMMENT_THANKS_TEXT=commentThanksMessage("TASTE & DARE");
export function eligibleCommentThanks(comment:{id:string;authorId?:string;authorName:string;body:string;postedAt?:Date},context:{ownId:string;ownName:string;since:number;now:number;language:string}){
 const at=comment.postedAt?.getTime();
 if(!/^\d+$/.test(comment.id)||!comment.authorId||!/^\d+$/.test(comment.authorId)||comment.authorId===context.ownId||comment.authorName.replace(/^@/,"").toLowerCase()===context.ownName.replace(/^@/,"").toLowerCase())return false;
 if(!Number.isFinite(at)||!Number.isFinite(context.since)||at!<context.since||at!>context.now+60_000||context.now-at!>=7*24*60*60_000)return false;
 return originalPrivateAppreciation(comment.body)&&Boolean(simpleThanksReply(comment.body,context.language));
}
