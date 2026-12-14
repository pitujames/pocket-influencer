import {describe,it,expect} from "vitest";
import {inspectShootWorthiness} from "@/radar/shoot-worthiness";
import {IDEA_REVIEW_VERSION,needsIdeaReview} from "@/domain/idea-quality";
import {radarCandidateSchema} from "@/domain/radar";
import {buildIdeaHandoff,selectedDirectionText} from "@/domain/idea-handoff";
import {vetoStoryEngine} from "./fixtures/idea-story";

const shootBrief={humanTension:"Dost ek safe choice chhodkar ek hi veto se host ko surprise kar sakta hai.",viewerTakeaway:"Actual chosen order, receipt aur dono ke honest reasons capture karo, verdict pehle se assume mat karo.",shootChecks:["Participant ki informed consent aur availability confirm karo.","Onsite menu, dietary needs aur bill cap agree karo.","Independent score aur finite tie rule camera par samjhao."],storyEngine:vetoStoryEngine};
const pitch={idea:"Dost ki safe choice ka aaj kya hoga?",hook:"Tera favourite order, lekin ek veto mera—apni choice badlega ya bill bharega?",game:"Dono apni choice likhkar lock karein; ek hi veto milega, neutral guest ek final pick dega.",shootBrief};
describe("shoot-worthy brief instead of restaurant plus random game",()=>{
  it("accepts a short hook and concrete proposed shoot brief",()=>expect(inspectShootWorthiness(pitch)).toEqual([]));
  it.each([
    "Deck se teen rounds mein bade card nikalne hain; sabse zyada jeeta toh bill bacha.",
    "Dono highest card draw karein; loser actual receipt pay karega.",
    "Calculator par bina dekhe pachaas seconds ka anuman lagakar rokna hai.",
    "Phone stopwatch ko ten seconds par stop karo, closest reading wins.",
  ])("rejects observed detachable mechanic: %s",game=>expect(inspectShootWorthiness({...pitch,game}).length).toBeGreaterThan(0));
  it("does not reject a normal timed turn as a stopwatch guessing episode",()=>{
    expect(inspectShootWorthiness({...pitch,game:"Har player 20 seconds mein apni choice likhe; timer sirf turn end karta hai. Ek veto ke baad dono choices reveal hon."})).toEqual([]);
  });
  it("preserves safe explicit creator-supplied game instead of silently rewriting it",()=>{
    const neutral={...pitch,idea:"Dost ka supplied round kaise niklega?",hook:"Tera chosen round aaj on camera khelenge!",shootBrief:{...shootBrief,humanTension:"Dost ke supplied round ki real choices camera par record karo.",storyEngine:{...vetoStoryEngine,firstFrame:"Agreed round ke props aur consenting players ko ek frame mein dikhao.",decision:"Dono agreed turn mein apna action lock karein, outcome actual footage se milega."}}};
    expect(inspectShootWorthiness({...neutral,game:"Dono highest card draw karein; loser actual receipt pay karega."},"Dost ke saath highest card game already plan kiya hai.")).toEqual([]);
    expect(inspectShootWorthiness({...neutral,game:"Phone stopwatch ko ten seconds par stop karo, closest reading wins."},"Stopwatch ka existing round preserve karo.")).toEqual([]);
  });
  it("requires useful details and a genuinely short spoken hook",()=>{
    expect(inspectShootWorthiness({...pitch,shootBrief:undefined}).join(" ")).toMatch(/Missing/);
    expect(inspectShootWorthiness({...pitch,hook:Array(25).fill("bhai").join(" ")}).join(" ")).toMatch(/too long/);
    expect(inspectShootWorthiness({...pitch,hook:"a".repeat(141)}).join(" ")).toMatch(/too long/);
  });
  it("keeps old artifacts readable, but does not call them newly reviewed",()=>{
    const candidate=radarCandidateSchema.parse({...pitch,id:"saved",whyNow:"Creator original hai, live trend nahi.",dnaFit:"Yeh channel ka people-led show hai.",format:"Food challenge",platforms:["youtube"],origin:"ai_original",confidence:"low",score:55});
    expect(needsIdeaReview(candidate,true)).toBe(true);
    expect(needsIdeaReview({...candidate,ideaReviewVersion:IDEA_REVIEW_VERSION},true)).toBe(false);
    expect(needsIdeaReview({...candidate,ideaReviewVersion:IDEA_REVIEW_VERSION,shootBrief:undefined},true)).toBe(true);
    expect(needsIdeaReview(candidate,false)).toBe(false);
    expect(needsIdeaReview({...candidate,ideaReviewVersion:1},true)).toBe(true);
  });
  it("carries usefulness and shoot checks into every specialist's plan context",()=>{
    const candidate=radarCandidateSchema.parse({...pitch,id:"reviewed",whyNow:"Creator original hai, live trend nahi.",dnaFit:"Yeh channel ka people-led show hai.",format:"Food challenge",platforms:["youtube"],origin:"ai_original",confidence:"low",score:55,ideaReviewVersion:IDEA_REVIEW_VERSION});
    expect(buildIdeaHandoff(candidate,[]).handoff.shootBrief).toEqual(shootBrief);
    const context=selectedDirectionText("Original thought",candidate);
    expect(context).toContain(shootBrief.viewerTakeaway);
    expect(context).toContain(shootBrief.shootChecks[0]);
    expect(context).toContain("not a verified result");
    expect(context).toContain(vetoStoryEngine.firstFrame);expect(context).toContain(vetoStoryEngine.sendTo);
  });
  it("rejects an attractive invented twist and refuses to stamp a brief without its story engine",()=>{
    expect(inspectShootWorthiness({...pitch,game:"Dono apni choice lock karein; final pick wala player jeete."}).join(" ")).toContain("veto");
    expect(needsIdeaReview({ideaReviewVersion:IDEA_REVIEW_VERSION,shootBrief:{...shootBrief,storyEngine:undefined}},true)).toBe(true);
    expect(needsIdeaReview({ideaReviewVersion:2,shootBrief},true)).toBe(true);
  });
  it.each(["firstFrame","viewerQuestion","reveal","sendTo","saveFor"] as const)("checks a new twist hidden in storyEngine.%s, not only the hook",field=>{
    const brief={...shootBrief,humanTension:"Dono apni written choice ko camera par lock karenge.",storyEngine:{...vetoStoryEngine,firstFrame:"Dono locked choices aur props ek frame mein dikhao.",decision:"Dono equal turns mein written choice lock karein.",[field]:"Ek hidden veto token se final outcome badal sakta hai."}};
    expect(inspectShootWorthiness({idea:"Dost ki locked choice kya hogi?",hook:"Apni final choice ab lock karo!",game:"Dono equal turns mein written choice lock karein, phir sealed choice reveal karein.",shootBrief:brief}).join(" ")).toContain("veto");
  });
  it("rejects a reach promise hidden in a filming brief",()=>{
    expect(inspectShootWorthiness({...pitch,shootBrief:{...shootBrief,storyEngine:{...vetoStoryEngine,saveFor:"Is exact reveal se guaranteed viral reach milegi."}}}).join(" ")).toContain("guarantee");
  });
});
