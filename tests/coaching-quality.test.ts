import {it,expect} from "vitest";
import {inspectCoaching} from "@/domain/coaching-quality";
import {buildLearningReview,readSafeLearningReview} from "@/domain/learning";
import {inspectReplyDraft} from "@/domain/reply-draft-quality";
const review=buildLearningReview([{platform:"instagram",capturedAt:new Date(),metrics:{views:200,saves:2}}]);
const advice={metric:"views",contextQuote:"A grey food hunt",improve:["Test a shorter opening question."],nextExperiment:{hypothesis:"A shorter question may change viewer response.",change:"Test a shorter opening for the grey food hunt.",measure:"Compare views on Instagram, same format and elapsed time."}};
it("accepts an anchored tentative experiment with an available metric",()=>expect(inspectCoaching(advice,review.evidence,"A grey food hunt")).toEqual([]));
it("rejects the observed ungrounded promise and audiovisual diagnosis",()=>{
 expect(inspectCoaching({...advice,improve:["Audio is poor, improve clarity"],nextExperiment:{...advice.nextExperiment,hypothesis:"This will improve retention"}},review.evidence,"A grey food hunt").length).toBeGreaterThan(0);
});
it("rejects invented context and unavailable retention",()=>{
 expect(inspectCoaching({...advice,contextQuote:"Invented restaurant",metric:"averageViewDurationSeconds",nextExperiment:{...advice.nextExperiment,measure:"Compare retention"}},review.evidence,"A grey food hunt").length).toBeGreaterThan(1);
});
it("does not circulate unchecked old coaching into crew memory",()=>{
 const safe=readSafeLearningReview({...review,adviceVersion:undefined,keep:["Keep the fast-paced montage"],improve:["Your audio is bad"],nextExperiment:{hypothesis:"This will improve reach",change:"Invented change",measure:"Invented measure"}})!;
 expect(safe.keep.join()).not.toContain("montage");expect(safe.improve.join()).not.toContain("audio");expect(safe.evidence).toEqual(review.evidence);expect(safe.adviceSource).toBe("snapshot_only");
});
it("holds back unsolicited prompts and future promises in real reply drafts",()=>{
 expect(inspectReplyDraft("🔥🔥","Thanks! Agla colour batao jaldi! 🩶🔥").length).toBeGreaterThan(0);
 expect(inspectReplyDraft("❤️❤️","Agli baar aur crazy challenge laate hain!").length).toBeGreaterThan(0);
 expect(inspectReplyDraft("🔥🔥","Shukriya! 🩶🙌")).toEqual([]);
});
