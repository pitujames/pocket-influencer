import {beforeEach,expect,it,vi} from "vitest";
import {testDNA,testIdea,testPlan} from "./fixtures/crew-plan";
import {CONTENT_PLATFORMS} from "@/domain/platforms";
const {ask}=vi.hoisted(()=>({ask:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("ai",()=>({generateObject:ask}));
vi.mock("@/ai/model",()=>({createUserModel:()=>({})}));
import {buildNativePackaging} from "@/crew/packaging";
const future=(hours:number)=>new Date(Date.now()+hours*3_600_000).toISOString();
const current={...testPlan,
 timing:{trendStatus:"unknown" as const,trendReason:"No verified recent momentum",confidence:"low" as const,basis:"audience_estimate" as const,basisLabel:"Audience estimate only",shootBy:future(24),publishBy:future(72),recommendedPublishAt:future(48),timezone:"Asia/Kolkata",platformSlots:CONTENT_PLATFORMS.map(platform=>({platform,day:"Monday",time:"18:30",reason:"Estimate only, confirm locally"})),dailyReminder:{time:"09:00",message:"Prepare the next step"}},
 seo:{searchIntent:"Friends cafe challenge",primaryKeyword:"food game",keywordPlan:[{keyword:"food game",role:"discovery" as const,priority:"high" as const},{keyword:"Snack Match",role:"brand" as const,priority:"medium" as const},{keyword:"cafe",role:"context" as const,priority:"medium" as const},{keyword:"Bill Game",role:"series" as const,priority:"low" as const}],channelKeyword:"Snack Match",seriesName:"Bill Game",brandedHashtags:["SnackMatch"],usageRule:"Use channel identity naturally"},
 engagement:{scriptLine:testPlan.script[2].dialogue,scriptPlacement:"Before payoff",intent:"Ask a prediction",matchSignals:["dost","bill","naam"],replyGoal:"Answer the real question",sampleReply:"Tum kya choose karte?",dmGuidance:"Review before responding",mode:"draft_only" as const}};
const brief={facts:[{fact:"Two friends",sourceQuote:"two friends"}],unknowns:[],audienceLanguage:"Hinglish",angles:[{angle:"Naam mat bol",tension:"Bill ka risk",reason:"Dost ka challenge"}],selectedAngle:0,platformDirections:CONTENT_PLATFORMS.map(platform=>({platform,direction:"Dost ka challenge"}))};
const review={factualErrors:[],languageErrors:[],promiseMismatches:[],revisions:["Use a sharper natural hook"],scores:{specificity:3,naturalVoice:4,curiosity:3,platformFit:4}};
const input={provider:"google" as const,key:"test",modelName:"test",dna:testDNA,idea:testIdea,current,nextId:"f99d5262-edb4-4874-a7bb-00a8a0456f7f",deadline:null};
const draft={...current,packages:current.packages.map((p,i)=>({...p,hook:`Tum kya choose karoge ${i}?`}))};
function queue(...objects:unknown[]){objects.forEach(object=>ask.mockResolvedValueOnce({object}));}
beforeEach(()=>ask.mockReset());
it("keeps a complete fact-reviewed draft with visible style notes after bounded polishing",async()=>{
 queue(brief,draft,review,draft,review);
 const saved=await buildNativePackaging(input);
 expect(saved?.packages).toHaveLength(6);
 expect(saved?.reviewWarnings?.join(" ")).toContain("sharper natural hook");
 expect(saved?.packages.every(p=>p.sourceArtifactId===input.nextId)).toBe(true);
 expect(ask).toHaveBeenCalledTimes(5);
});
it("never saves a factual contradiction as a style warning",async()=>{
 const unsafe={...review,factualErrors:["Invented winner"]};queue(brief,draft,unsafe,draft,unsafe);
 expect(await buildNativePackaging(input)).toBeNull();
});
it("never saves an incomplete platform handoff",async()=>{
 queue(brief,{...draft,packages:[]},{...draft,packages:[]});
 expect(await buildNativePackaging(input)).toBeNull();
});
it("keeps the last reviewed safe draft if a later polish request fails",async()=>{
 queue(brief,draft,review);ask.mockRejectedValueOnce(new Error("provider unavailable"));
 expect((await buildNativePackaging(input))?.reviewWarnings?.length).toBeGreaterThan(0);
});
it("repairs an unfilmed invented result in the script as well as the packages",async()=>{
 const unsafe={...current,script:current.script.map((beat,i)=>i===3?{...beat,dialogue:"Main jeet gaya aur dost ne bill bhara!"}:beat)};
 const repaired={...draft,script:current.script,promise:current.promise};
 queue(brief,{...draft,script:unsafe.script},{...review,factualErrors:["The script assumes who won before filming"]},repaired,review);
 const saved=await buildNativePackaging({...input,current:unsafe,allowStoryRepair:true});
 expect(saved?.script[3].dialogue).toBe(current.script[3].dialogue);
 expect(ask.mock.calls[3][0].prompt).toContain("The script assumes who won before filming");
 expect(ask.mock.calls[3][0].prompt).toContain("STORY REPAIR IS REQUIRED");
});
it("does not replace the creator's saved script during a packaging-only upgrade",async()=>{
 const rewrite={...draft,script:draft.script.map((beat,i)=>i===1?{...beat,dialogue:"An unrelated replacement"}:beat)};
 queue(brief,rewrite,review,rewrite,review);
 expect((await buildNativePackaging(input))?.script[1]).toEqual(current.script[1]);
});
it("rejects story repair that changes the beat layout of the selected episode",async()=>{
 const wrong={...draft,script:draft.script.map((beat,i)=>i===2?{...beat,time:"different time"}:beat)};
 queue(brief,wrong,wrong);
 expect(await buildNativePackaging({...input,allowStoryRepair:true})).toBeNull();
});
