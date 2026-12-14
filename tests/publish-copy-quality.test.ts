import {describe,it,expect} from "vitest";
import {inspectPublishCopy} from "@/domain/publish-copy-quality";
import {finishedVideoEditorialRules} from "@/ai/publish-copy";
import {vi} from "vitest";
import type {ChannelDNA,PlatformPackage} from "@/domain/contracts";
vi.mock("server-only",()=>({}));
const dna={languages:["Hinglish"]} as ChannelDNA;
const base={platform:"youtube",title:"Mele Mein Grey Khana Milega Kya?",hook:"Grey nahi mila toh bill tera!",caption:"Internet par grey nahi mila, toh mele mein dhoondhne gaye!",description:"Thane ke Jambli Naka mele mein grey khana dhoondhne ki race hai. Jo pehle dhoondhega woh jeetega aur haarne wala bill bharega. Tum kya dhoondhte?",cta:"Tum kya dhoondhte?",keywords:["grey food","Thane mela","food hunt"],hashtags:["FoodHunt"],sourceArtifactId:"test"} as PlatformPackage;
describe("finished video editorial contract",()=>{
 it("checks primary language, not a secondary research language",()=>{
  const englishTitle={...base,title:"Can We Find Grey Food At This Fair?"};
  expect(inspectPublishCopy([englishTitle],dna,"grey food hunt").join(" ")).toContain("primary-language");
  expect(inspectPublishCopy([englishTitle],{languages:["English","Hindi"]} as ChannelDNA,"grey food hunt").join(" ")).not.toContain("primary-language");
 });
 it("rejects invented rupee stakes but permits supplied item prices",()=>{
  expect(inspectPublishCopy([{...base,title:"₹500 Ka Grey Khana Milega Kya?"}],dna,"grey hunt").join(" ")).toContain("unsupported rupee");
  expect(inspectPublishCopy([{...base,title:"₹110 Ka Leg, Bill Kiska Hoga?"}],dna,"₹110 tandoori leg").join(" ")).not.toContain("unsupported rupee");
 });
 it("rejects duplicate captions and templated platform headlines",()=>{const items=["youtube","instagram","facebook"].map(platform=>({...base,platform} as PlatformPackage));expect(inspectPublishCopy(items,dna,"grey hunt").join(" ")).toContain("repeat the same template");expect(inspectPublishCopy(items,dna,"grey hunt").join(" ")).toContain("duplicate captions");});
 it("preserves hunt, inverted bill deals and unknown outcomes in the generation rules",()=>{expect(finishedVideoEditorialRules).toContain("who likes it more pays");expect(finishedVideoEditorialRules).toContain("food hunt is not a taste review");expect(finishedVideoEditorialRules).toContain("per-item price from total bill");expect(finishedVideoEditorialRules).toContain("NOT watched");});
 it("checks the actual posted caption, not just a good separate hook",()=>{expect(inspectPublishCopy([{...base,caption:"Day4 ka rapid fire challenge."}],dna,"Wrong answers only rapid fire").join(" ")).toContain("actual posted text");expect(inspectPublishCopy([{...base,caption:"Loser bharega bill!"}],dna,"Grey food dhoondhne ki race").join(" ")).toContain("grey-food hunt");expect(inspectPublishCopy([{...base,caption:"Winner khayega loser bharega."}],dna,"Jisko zyada pasand, bill woh bharega.").join(" ")).toContain("liking-based bill deal");});
 it("does not misclassify normal inflected Hinglish as English or leak editorial labels",()=>{expect(inspectPublishCopy([{...base,cta:"Kisne jeeta hoga yeh game?"}],dna,"hunt").join(" ")).not.toContain("primary-language");expect(inspectPublishCopy([{...base,caption:"Essential rule: grey dhoondho aur bill bachao"}],dna,"hunt").join(" ")).toContain("internal editorial labels");});
});
