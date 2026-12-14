import {canAutoReply} from "./auto-reply";
import {replyFingerprint} from "./post-sharing";
const positive=new Set("nice mast lovely love loved amazing awesome super superb great tasty yummy delicious wow best fantastic good beautiful accha achha sahi jhakaas badiya sundar zabardast solid funny hilarious relatable enjoyable entertaining looks look looking treat perfect excellent brilliant cute मजेदार मस्त भारी छान सुंदर जबरदस्त शानदार अच्छा वाह कमाल".split(" "));
const neutral=new Set("video videos reel reels bro bhai bhaisaab bhau food foods content taste it this is was so very ekdum bahut khup too really such a the for real fr same me lol lmao rofl haha hahaha hahahaha ha हाहा बहुत वीडियो भाऊ एकदम खूप".split(" "));
const laughter=new Set("for real|fr|same|me fr|lol|lmao|rofl|haha|hahaha|hahahaha|ha ha|हाहा".split("|"));
const allowedEmoji=new Set(Array.from("❤🩶🥰🙌🔥👏👍💯😍😋🤤✨😂🤣😆😹😄😁😀😊☺🤩😎🥳😻🤗👌"));
const mention=/(^|\s)@[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}(?=\s|$|[!,])/g;
function cleanMentions(body:string){return body.replace(mention," ").trim();}
/** Recognized positive reactions only. A mention does not turn a conversation into a question. */
export function simpleThanksKind(body:string):"thanks"|"laugh"|null{
 if(!body.trim()||body.length>180||/[0-9?？:/\\\u0000-\u001f]/u.test(body))return null;
 const clean=cleanMentions(body.normalize("NFKC"));if(clean.includes("@"))return null;
 const emoji=clean.match(/\p{Extended_Pictographic}/gu)??[];if(emoji.some(value=>!allowedEmoji.has(value)))return null;
 const text=clean.replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu," ").toLowerCase().replace(/[!.,।\s]+/g," ").trim();
 const laugh=emoji.some(value=>/[😂🤣😆😹]/u.test(value))||laughter.has(text);
 if(text){const tokens=text.split(/\s+/);if(!tokens.every(word=>positive.has(word)||neutral.has(word))||!tokens.some(word=>positive.has(word))&&!laughter.has(text))return null;}
 else if(!emoji.length)return null;
 return laugh?"laugh":"thanks";
}
function pool(body:string,language:string){
 const kind=simpleThanksKind(body);if(!kind)return [];
 const hindi=/hinglish|hindi|हिंदी/i.test(language),marathi=/marathi|मराठी/i.test(language);
 const thanks=marathi?["धन्यवाद! 🙌","खूप धन्यवाद! 🩶","तुमच्या पाठिंब्यासाठी धन्यवाद! 🙌","प्रेमासाठी धन्यवाद! 🩶","प्रतिक्रियेसाठी धन्यवाद! 🙌","मनापासून धन्यवाद! 🩶","धन्यवाद भाऊ! 🙌","खूप खूप धन्यवाद! 🩶","तुमची प्रतिक्रिया वाचून छान वाटलं! 🙌","पाठिंब्यासाठी आभार! 🩶","तुमच्या प्रेमासाठी आभार! 🙌","खूप छान, धन्यवाद! 🩶","आभार! 🙌","खूप आभार! 🩶","प्रेम आणि पाठिंब्यासाठी धन्यवाद! 🙌","ही प्रतिक्रिया आवडली! 🩶","हे वाचून आनंद झाला! 🙌","तुमच्या शब्दांसाठी धन्यवाद! 🩶","छान वाटलं हे वाचून! 🙌","मनापासून आभार! 🩶"]:hindi?["Shukriya! 🩶🙌","Bahut shukriya! 🩶","Support ke liye shukriya! 🙌","Thank you! 🩶","Pyaar ke liye shukriya! 🙌","Dil se shukriya! 🩶","Shukriya bhai! 🙌","Bahut bahut shukriya! 🩶","Yeh padhke achha laga! 🙌","Support ke liye thank you! 🩶","Itne pyaare words ke liye shukriya! 🙌","Thank you, dil se! 🩶","Appreciate the love! 🙌","Bahut pyaar! 🩶","Comment ke liye shukriya! 🙌","Yeh comment mast laga! 🩶","Padhke smile aa gayi! 🙌","Kind words ke liye thank you! 🩶","Achha laga tumhara comment! 🙌","Thank you for the support! 🩶"]:["Thank you! 🩶🙌","Thanks for the support! 🙌","Much appreciated! 🩶","Thank you for the kind words! 🙌","Appreciate the love! 🩶","Thanks so much! 🙌","Thank you for watching! 🩶","That means a lot! 🙌","Lovely to read this! 🩶","Thanks for your comment! 🙌","So glad to read this! 🩶","Really appreciate it! 🙌","Thanks for the love! 🩶","Appreciate your support! 🙌","That made me smile! 🩶","Thank you so much! 🙌","Grateful for the love! 🩶","Love this comment! 🙌","Thanks for being here! 🩶","Appreciate the kind words! 🙌"];
 const laugh=marathi?["हाहा! 😂🙌","हसवलं या प्रतिक्रियेने! 😂","😂 अगदी!","😂🩶"]:hindi?["Hahaha! 😂🙌","Hasi aa gayi! 😂","😂 Bilkul!","Hahaha, mast! 😂","😂 Yeh reaction!","Haha! 😂🩶","Hahaha bhai! 😂","😂🙌"]:["Hahaha! 😂🙌","That reaction! 😂","Haha, love it! 😂","😂 So relatable!","Hahaha! 😂🩶","😂🙌"];
 return kind==="laugh"?[...laugh,...thanks]:thanks;
}
export function approvedSimpleThanksReply(body:string,language:string,reply:string){return pool(body,language).includes(reply)&&canAutoReply(cleanMentions(body),{category:"simple_appreciation",confidence:1,reply});}
export function simpleThanksReply(body:string,language:string,previous:ReadonlySet<string>=new Set()):string|null{return pool(body,language).find(reply=>!previous.has(replyFingerprint(reply))&&approvedSimpleThanksReply(body,language,reply))??null;}
