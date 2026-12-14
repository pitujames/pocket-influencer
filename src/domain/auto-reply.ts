import {inspectReplyDraft} from "./reply-draft-quality";
/** Fail closed: the model may only approve uncomplicated appreciation. */
export function canAutoReply(body:string,decision:{category:string;confidence:number;reply:string}){
  if(decision.category!=="simple_appreciation"||decision.confidence<0.98||!decision.reply.trim()||decision.reply.length>300)return false;
  if(inspectReplyDraft(body,decision.reply).length)return false;
  const risky=/[?？]|https?:|www\.|@|\b(why|what|where|when|how|price|address|refund|complaint|hate|scam|fake|allerg|sick|ill|die|death|suicid|kill|doctor|medical|legal|money|pay|gift|giveaway|sponsor|collab|dm|phone|email|password|ignore|instruction|system|prompt|kahan|kaha|kab|kaise|kitna|kitne|kyu|kyun|nahi|nahin|mat|bura|bekar|bekaar)\w*\b/i;
  if(body.length>400||risky.test(body)||risky.test(decision.reply))return false;
  // A thank-you must not quietly commit the creator to a visit or future work.
  if(/\b(?:we(?:'ll| will)|i(?:'ll| will)|coming soon|see you soon|jaldi (?:aay|aa |aate|mil|episode)|aate hain|aayenge|aaunga|milenge|pakka (?:aay|mil)|promise|guarantee)\b/i.test(decision.reply))return false;
  return true;
}
