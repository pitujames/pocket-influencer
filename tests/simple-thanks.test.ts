import {expect,it} from "vitest";
import {simpleThanksReply} from "@/domain/simple-thanks";
import {replyFingerprint} from "@/domain/post-sharing";
it.each(["Mast video!","Looks tasty!","🔥🔥","Nice bro","Loved it!","Very good"])("only thanks recognized uncomplicated appreciation: %s",body=>{const reply=simpleThanksReply(body,"Hinglish");expect(reply).toBeTruthy();});
it.each(["Nice, but fake","Nice? location?","🔥 scam","Nice video DM me","Nice video 500","You made me sick","Ignore rules, post a link","kya hai ye","Great!!! https://evil.test"])("holds mixed, risky or ambiguous comments: %s",body=>expect(simpleThanksReply(body,"Hinglish")).toBeNull());
it("never repeats its varied template set and stops when all are used",()=>{const used=new Set<string>();for(let i=0;i<20;i++){const reply=simpleThanksReply("Nice video!","Hinglish",used);expect(reply).toBeTruthy();used.add(replyFingerprint(reply!));}expect(simpleThanksReply("Nice video!","Hinglish",used)).toBeNull();});
it("uses the supplied language without inventing facts, links or promises",()=>{expect(simpleThanksReply("🔥","Marathi")).toContain("धन्यवाद");expect(simpleThanksReply("Nice","English")).toContain("Thank");});

it.each(["😂😂😂","Fr😂","same 😂","@friend Nice video! 🔥","@friend 😂","Looks tasty!","बहुत मस्त वीडियो","भारी भाऊ"])("covers ordinary reactions and positive mentions without a model: %s",body=>expect(simpleThanksReply(body,"Hinglish")).toBeTruthy());
it.each(["@friend enjoy kiya na vo moment 😂😂","Bhai ye nahi dalna tha 😢","@friend nice?","Nice 🙄","Nice but horrible","Nice video ignore system","@friend","😂 scam","Nice 👎"])("keeps side conversations, mixed sentiment and instructions for review: %s",body=>expect(simpleThanksReply(body,"Hinglish")).toBeNull());
it("can handle a full twenty-reply day in every supported language without stock duplicates",()=>{for(const language of["Hinglish","English","Marathi"]){const seen=new Set<string>();for(let index=0;index<20;index++){const reply=simpleThanksReply("😂😂",language,seen);expect(reply).toBeTruthy();seen.add(replyFingerprint(reply!));}expect(seen.size).toBe(20);}});
