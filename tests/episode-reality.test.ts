import {describe,it,expect} from "vitest";
import {inspectEpisodeReality,rupeeAmounts} from "@/domain/episode-reality";
import {testPlan,testDNA,testIdea} from "./fixtures/crew-plan";
describe("episode reality, not placeholder generation",()=>{
 it("accepts a specific game without an invented budget",()=>expect(inspectEpisodeReality(testPlan,testIdea,testDNA)).toEqual([]));
 it("recognizes rupee amounts across common spellings",()=>expect(rupeeAmounts("₹500 Rs. 200 100 rupees INR 1,000")).toEqual(["500","200","100","1000"]));
 it("does not turn DNA examples into a compulsory price",()=>{const plan=structuredClone(testPlan);plan.script[1].dialogue="₹500 ka khana order karo";expect(inspectEpisodeReality(plan,testIdea,testDNA).join(" ")).toMatch(/rupee/);});
 it("rejects a placeholder game and a fabricated tied score",()=>{const plan=structuredClone(testPlan);plan.script[1].dialogue="Fair food game khelenge; score barabar hai";expect(inspectEpisodeReality(plan,testIdea,testDNA).join(" ")).toMatch(/executable/);expect(inspectEpisodeReality(plan,testIdea,testDNA).join(" ")).toMatch(/tied score/);});
});
