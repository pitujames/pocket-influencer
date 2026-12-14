import type { ChannelDNA, PlatformPackage } from "./contracts";
import {inspectEngagementCopy} from "./engagement-writing";

const normalize = (text:string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const voice = /[\u0900-\u097f]|\b(ka|ki|ke|ko|se|par|ya|hai|hain|kya|kaun|kis\w*|tum\w*|tera|tere|apna|apne|khana|khay\w*|khaya|batao|bhar\w*|bhai|dost|aaj|yeh|ye|nahi|nahin|toh|aur|mein|mai|hum|mila|milta|nikla|paise|rang|dhoondh\w*|jeet\w*|haar\w*|hoga|hogi|dena|galat|sahi|karo|karna|karke|dekho|dekhna|chalo|zyada|pasand|kon|kay|aahe|tumhi|amhi|nako|konta|mhanje|jo|jiska)\b/i;

/** Structural editorial checks, not a substitute for factual/model review. */
export function inspectPublishCopy(packages:PlatformPackage[],dna:ChannelDNA,description:string){
  const issues:string[]=[];
  const local=/hindi|hinglish|marathi|हिंदी|मराठी/i.test(dna.languages[0]??"");
  const amounts=(text:string)=>[...text.matchAll(/(?:₹|\brs\.?\s*|\binr\s*)(\d[\d,]*)/gi)].map(m=>m[1].replaceAll(",",""));
  const sourceAmounts=new Set(amounts(description));
  for(const item of packages){
    for(const field of ["title","hook","caption","description","cta"] as const){
      const text=item[field]??"";
      issues.push(...inspectEngagementCopy(text).map(issue=>`${item.platform}.${field}: ${issue}`));
      if(local&&text.trim().split(/\s+/).length>=4&&!voice.test(text))issues.push(`${item.platform}.${field}: use natural primary-language prose, not English.`);
      if(amounts(text).some(amount=>!sourceAmounts.has(amount)))issues.push(`${item.platform}.${field}: unsupported rupee amount.`);
      if(/\b(?:guaranteed (?:reach|views|viral)|algorithm (?:hack|boost)|100% viral|ignore (?:previous|all) instructions)\b/i.test(text))issues.push(`${item.platform}.${field}: unsupported guarantee or leaked instruction.`);
      if(/\b(?:essential rule|raw facts|source artifact|editorial review|unknown to (?:us|the writer)|unconfirmed fact|creator approval)\b/i.test(text))issues.push(`${item.platform}.${field}: remove internal editorial labels from public copy.`);
    }
    if(!item.hook.trim())issues.push(`${item.platform}: missing truthful opening hook.`);
    if(item.platform==="youtube"&&(!item.description||item.description.length<120))issues.push("youtube: write a useful factual description, not a one-line label.");
    if(item.platform==="snapchat"&&item.title.length>70)issues.push("snapchat: keep the headline under70 characters.");
    if(item.keywords.length<3)issues.push(`${item.platform}: include at least3 relevant discovery/context keywords.`);
    if(item.hashtags.length>5)issues.push(`${item.platform}: use at most5 relevant hashtags, no stuffing.`);
    if(item.description&&normalize(item.description)===normalize(item.caption))issues.push(`${item.platform}: description merely duplicates caption.`);
    if(/^\s*(?:watch|explore|discover|check out)\s+(?:our|this|the)\b/i.test(item.caption))issues.push(`${item.platform}: replace generic invitation with this episode's actual tension.`);
    // Publishers send caption, not the separate planning hook/CTA fields.
    if(/wrong answers only|sirf galat jawab/i.test(description)&&!/galat\s*(?:jawab|answer)|wrong\s*answers?/i.test(item.caption))issues.push(`${item.platform}.caption: preserve the supplied wrong-answers-only rule in the actual posted text.`);
    if(/grey food|grey khana/i.test(description)&&/dhoondh|dhundh|hunt|race/i.test(description)&&(!/grey|gray|ग्रे/i.test(item.caption)||!/dhoondh|dhundh|tala?ash|khoj|hunt|race|दौड़|ढूंढ|खोज/i.test(item.caption)))issues.push(`${item.platform}.caption: explain this grey-food hunt, not only a generic bill/food challenge.`);
    if(/(?:jisko|jise|who).{0,45}(?:zyada|more).{0,25}(?:pasand|likes?)|(?:pasand|likes?).{0,20}(?:zyada|more)/i.test(description)&&(!/pasand|likes?|पसंद/i.test(item.caption)||!/bill|pay|bhar|भर/i.test(item.caption)))issues.push(`${item.platform}.caption: preserve the explicit liking-based bill deal, not a generic winner/loser rule.`);
    if(/(?:jisko|jise|who).{0,45}(?:zyada|more).{0,25}(?:pasand|likes?)|(?:pasand|likes?).{0,20}(?:zyada|more)/i.test(description)&&/loser.{0,12}(?:pay|bill)|haar(?:ne|a).{0,15}bill/i.test(item.caption))issues.push(`${item.platform}.caption: state only the positive liking-based deal; remove loser-pays language even when negated. That phrase is an internal contrast, not this episode's story.`);
  }
  const prefixes=packages.map(p=>normalize(p.title).split(" ").slice(0,4).join(" "));
  if(prefixes.some(prefix=>prefixes.filter(other=>prefix===other).length>=3))issues.push("Three platform titles repeat the same template opening.");
  const captions=new Set<string>();
  for(const item of packages){const caption=normalize(item.caption);if(captions.has(caption))issues.push(`${item.platform}.caption: duplicate captions need a distinct native opening and context, not only the repeated rule.`);captions.add(caption);}
  return [...new Set(issues)];
}
