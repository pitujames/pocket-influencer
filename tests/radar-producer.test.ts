import {describe,expect,it,vi} from "vitest";
import type {ChannelDNA,SourceEvidence} from "@/domain/contracts";
import {buildProducerDraft,isPeopleLedFoodShow} from "@/radar/producer";
import {gameFamily,inspectRadarPortfolio} from "@/radar/quality";
import {runRadarTeam} from "@/radar/team";
import {vetoStoryEngine} from "./fixtures/idea-story";
import {IDEA_REVIEW_VERSION} from "@/domain/idea-quality";

const {generate}=vi.hoisted(()=>({generate:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("ai",()=>({generateText:generate,Output:{object:({schema}:{schema:unknown})=>({type:"object",schema})}}));
vi.mock("@/ai/model",()=>({createUserModel:vi.fn(()=>({}))}));

const dna:ChannelDNA={channelName:"Taste & Dare",contentFormat:"People-led food challenge game show",niche:"Food and real people",audience:"Local food lovers",languages:["Hinglish"],regions:["Thane"],baseLocation:"Thane",episodeFlow:"₹500, rock paper scissors example; winner eats loser pays",nonNegotiables:["real person","favourite place"],tone:["funny"],pillars:["friends","followers","random","guest"],promise:"Winner eats, loser pays",avoid:["dangerous eating"],resources:{camera:"phone",teamSize:3,editingLevel:"beginner"}};
const names=["Gajanan Vada Pav","Rajmata Vadapav","Mast Punjab","Lucky Restaurant","Preeti Sandwich","Kohinoor Cafe","Royal Biryani","Green Leaf Restaurant","Amritsari Kitchen","Tandoor House","Sonu Sandwich","Food Studio","Mango Cafe","Punjabi Dhaba"];
const sources:SourceEvidence[]=names.map((name,index)=>({id:`p-${index}`,platform:"google_places",title:`${name} · Naupada, Thane West`,url:`https://maps.google.com/place-${index}`,excerpt:"Restaurant · 4.4★ · 350 reviews",signalType:"local_opportunity",status:"live",capturedAt:new Date().toISOString(),locationScope:"start",distanceKm:2}));

const pitch = {
  directionSlot:0,
  idea:"Dost ki pasand uske order se jeet paayegi?",
  hook:"Tere favourite spot par teri pick ko meri pick se takkar dein—haar gaye toh bill apna!",
  audienceNeed:"Viewer ko yahan apne dost ke saath order chunne ka naya tareeka milega.",
  opportunityGap:"Sirf review ki jagah yahan do logon ki asli choice ka mukaabla hai.",
  angle:"Dost ko apni jagah par apni choice defend karni hai.",
  dnaFit:"Yeh tumhara person-first food game hai, bill ka clear daav bhi hai.",
  participant:"Ek adult dost jo is spot ko apni pasand confirm kare",
  location:"Mast Punjab, Thane",
  game:"Dono menu se apna ek item choose karein; har player ek veto se opponent ko nayi available pick lene ko keh sakta hai, phir dono alag final picks lock karein. Ek consenting neutral guest dono ko taste karke ek final pick likhe. Guest ko game ke pehle agree karna hai ki ek pick choose karega; pass kare toh round shuru nahi hoga. Guest ki selected pick wala player jeete.",
  gameSummary:"Ek pick aur ek veto ke baad alag final picks lock; neutral guest ek final pick de. Us pick wala jeete, pass par round cancel.",
  watchFor:"Guest ka sealed final pick khulega tab pata chalega kiski choice aur bill bachenge.",
  venueFit:"Dost ki proposed favourite jagah; do available food choices aur filming permission pehle confirm karni hai.",
  stake:"Actual do agreed items ka bill, dono ka cap pehle fix hoga.",
  payoff:"Winner khayega, loser agreed bill bharega; dono ko food milega.",
  venueSourceId:"p-2",sourceIds:["p-2"],
  shootBrief:{humanTension:"Dost ko apni regular pick par bharosa hai; host ek hi veto se uska safe order badal sakta hai.",viewerTakeaway:"Dono actual orders, receipt aur apne taste ke reasons record karo, taaki viewer apni pasand se choice kar sake.",shootChecks:["Dost ki availability, consent aur favourite nomination confirm karo.","Available alternatives, dietary needs aur actual bill cap pehle lock karo.","Neutral guest ki consent aur ek clear final pick dene ka rule confirm karo."],storyEngine:vetoStoryEngine},
};
const approved={slot:0,approve:true,watchability:9,clarity:9,contextFit:9,usefulness:9,distinctness:9,reason:"Visible independent choice, exact playable result and person-led tension.",blockingIssues:[],decisionQuote:"har player ek veto se opponent ko nayi available pick lene ko keh sakta hai",revealQuote:"Guest ki selected pick wala player jeete."};
const run=()=>runRadarTeam({provider:"google",apiKey:"test-key",selectedModel:"gemini-3.5-flash-lite",dna,evidence:sources});
const respond=(body:unknown)=>({text:JSON.stringify(body)});
const storyRoom={directions:[{premise:pitch.idea,person:pitch.participant,turningPoint:pitch.watchFor,game:pitch.game,gameSummary:pitch.gameSummary,shootBrief:pitch.shootBrief}]};
const resetProducer=()=>generate.mockReset().mockResolvedValueOnce(respond(storyRoom));
const rejectPitch=(changed:typeof pitch)=>generate.mockReset().mockImplementation(async({prompt}:{prompt:string})=>respond(prompt.startsWith("Design TWO")?{directions:[{...storyRoom.directions[0],game:changed.game}]}:{candidates:[changed]}));
describe("fresh episodes, not locked-template polishing",()=>{
  it("preserves legacy draft safety without using that catalogue for fresh generation",()=>{
    const draft=buildProducerDraft(dna,sources);
    expect(inspectRadarPortfolio(draft,dna,sources)).toEqual([]);
    expect(new Set(draft.map(card=>gameFamily(card.game))).size).toBe(6);
    expect(draft.map(card=>card.game+" "+card.stake).join(" ")).not.toMatch(/₹500|rock.paper.scissors|staff/i);
  });
  it("returns only independently approved fresh pitches, without padding to six",async()=>{
    resetProducer();
    generate.mockResolvedValueOnce(respond({candidates:[pitch]})).mockResolvedValueOnce(respond({verdicts:[approved]}));
    const result=await run();
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0].game).toBe(pitch.game);
    expect(result.candidates[0].gameSummary).toBe(pitch.gameSummary);
    expect(result.candidates[0].location).toContain("Mast Punjab");
    expect(result.candidates[0].confidence).toBe("low");
    expect(result.candidates[0].shootBrief).toEqual(pitch.shootBrief);
    expect(result.candidates[0].ideaReviewVersion).toBe(IDEA_REVIEW_VERSION);
    expect(generate.mock.calls[0][0].prompt).not.toContain("LOCKED EPISODES");
    expect(generate.mock.calls[1][0].prompt).toContain(storyRoom.directions[0].premise);
    expect(generate.mock.calls[0][0].maxOutputTokens).toBeGreaterThanOrEqual(4096);
    expect(generate.mock.calls.every(([request])=>request.output?.type==="object" && request.output.schema)).toBe(true);
  });
  it("cannot inject venue identity, hype status, scores or evidence",async()=>{
    resetProducer();
    generate.mockResolvedValueOnce(respond({candidates:[{...pitch,location:"Invented palace",game:"Card writer invented completely different rules instead of preserving the chosen story-room game.",watchFor:"Card writer invented a winner and a reaction for the reveal.",venueStatus:"viral_now",confidence:"high",scoreBreakdown:{momentum:100}}]}))
      .mockResolvedValueOnce(respond({verdicts:[approved]}));
    const result=await run();
    expect(result.candidates[0].location).not.toContain("Invented");
    expect(result.candidates[0]).not.toMatchObject({venueStatus:"viral_now"});
    expect(result.candidates[0].scoreBreakdown.momentum).toBe(20);
    expect(result.candidates[0].game).toBe(pitch.game);
    expect(result.candidates[0].watchFor).toBe(pitch.watchFor);
    rejectPitch({...pitch,sourceIds:["fake-source"]});
    await expect(run()).rejects.toThrow("No fresh episode");
    expect(generate).toHaveBeenCalledTimes(4);
  });
  it("rejects reviewer failures, missing reviews and repeated weak games instead of falling back",async()=>{
    for(const verdicts of [[],[{...approved,approve:false}],[{...approved,watchability:5}],[{...approved,usefulness:7}],[{...approved,distinctness:7}],[{...approved,blockingIssues:["The actual choice is still not clear."]}],[{...approved,decisionQuote:"A completely invented player choice."}],[{...approved,revealQuote:"A completely invented final outcome."}],[approved,approved]]){
      generate.mockReset();
      for(let attempt=0;attempt<2;attempt++){
        generate.mockResolvedValueOnce(respond(storyRoom)).mockResolvedValueOnce(respond({candidates:[pitch]})).mockResolvedValueOnce(respond({verdicts}));
      }
      await expect(run()).rejects.toThrow("No fresh episode");
    }
    rejectPitch({...pitch,game:"Dono favourite food ke baare mein bolo; jo no-laugh duel mein last tak serious rahe woh jeete, best of three."});
    await expect(run()).rejects.toThrow("No fresh episode");
  });
  it("rejects unsupported budget, unsafe rules and malformed output without quiet templates",async()=>{
    for(const changed of [{...pitch,stake:"₹500 ka bill loser bharega."},{...pitch,game:"Speed eating: finish food in 10 seconds, jo pehle finish kare woh jeete."},{...pitch,venueSourceId:"unknown"}]){
      rejectPitch(changed);
      await expect(run()).rejects.toThrow();
    }
    generate.mockReset().mockResolvedValue({text:"not JSON"});
    await expect(run()).rejects.toThrow("no JSON");
  });
  it("reports an empty exhausted response without presenting a template as AI output",async()=>{
    generate.mockReset().mockResolvedValue({text:"",finishReason:"length"});
    await expect(run()).rejects.toThrow("empty response; finish reason: length");
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it("repairs an overlong story title before packaging instead of dropping the request",async()=>{
    generate.mockReset()
      .mockResolvedValueOnce(respond({directions:[{...storyRoom.directions[0],premise:"A".repeat(221)}]}))
      .mockResolvedValueOnce(respond(storyRoom))
      .mockResolvedValueOnce(respond({candidates:[pitch]}))
      .mockResolvedValueOnce(respond({verdicts:[approved]}));
    const result=await run();
    expect(result.candidates).toHaveLength(1);
    expect(generate.mock.calls[1][0].prompt).toContain("directions.0.premise");
    expect(generate.mock.calls[1][0].prompt).toContain("formatDefects");
  });
  it("does not apply the food producer to an unrelated niche",()=>{
    expect(isPeopleLedFoodShow({...dna,niche:"camera tutorials",contentFormat:"Technical tutorials",promise:"Learn photography",episodeFlow:"Explain camera settings"})).toBe(false);
  });
  it("repairs a malformed structured response once without relaxing creative review",async()=>{
    const malformed=Object.assign(new Error("invalid JSON"),{name:"AI_NoObjectGeneratedError"});
    generate.mockReset().mockRejectedValueOnce(malformed)
      .mockResolvedValueOnce(respond(storyRoom)).mockResolvedValueOnce(respond({candidates:[pitch]}))
      .mockResolvedValueOnce(respond({verdicts:[approved]}));
    expect((await run()).candidates).toHaveLength(1);
    expect(generate.mock.calls[1][0].prompt).toContain("FORMAT REPAIR");
    expect(generate).toHaveBeenCalledTimes(4);
  });
  it("does not retry an unavailable provider as if it were malformed JSON",async()=>{
    generate.mockReset().mockRejectedValue(new Error("insufficient quota"));
    await expect(run()).rejects.toThrow("insufficient quota");
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it("repairs specific schema paths without copying private generated payloads",async()=>{
    const malformed=Object.assign(new Error("invalid output"),{name:"AI_NoObjectGeneratedError",cause:{name:"AI_TypeValidationError",value:{private:"never echo this"},cause:{issues:[{path:["directions",0,"gameSummary"],code:"too_big",message:"private draft"}]}}});
    generate.mockReset().mockRejectedValueOnce(malformed).mockResolvedValueOnce(respond(storyRoom)).mockResolvedValueOnce(respond({candidates:[pitch]})).mockResolvedValueOnce(respond({verdicts:[approved]}));
    expect((await run()).candidates).toHaveLength(1);
    expect(generate.mock.calls[1][0].prompt).toContain("directions.0.gameSummary: too_big");
    expect(generate.mock.calls[1][0].prompt).not.toMatch(/never echo this|private draft/);
  });
  it("reports repeated structured failures accurately after exactly one repair",async()=>{
    generate.mockReset().mockRejectedValue(Object.assign(new Error("bad schema"),{name:"AI_NoObjectGeneratedError"}));
    await expect(run()).rejects.toMatchObject({kind:"format",stage:"story"});expect(generate).toHaveBeenCalledTimes(2);
  });
  it("retries a transient 503 once on the same model without a format-repair instruction",async()=>{
    generate.mockReset().mockRejectedValueOnce(Object.assign(new Error("high demand"),{statusCode:503}))
      .mockResolvedValueOnce(respond(storyRoom)).mockResolvedValueOnce(respond({candidates:[pitch]}))
      .mockResolvedValueOnce(respond({verdicts:[approved]}));
    expect((await run()).candidates).toHaveLength(1);
    expect(generate.mock.calls[1][0].prompt).toBe(generate.mock.calls[0][0].prompt);
    expect(generate).toHaveBeenCalledTimes(4);
  });
  it("rejects the incomplete and trivially riggable games observed in live output",async()=>{
    for(const game of [
      "Teen turns mein hidden task ka answer lock karo; zyada accurate answer ko point aur final mutual challenge se tie todo.",
      "Dono calculator par secret digit choose karein; bada digit jeetega aur battery percentage se tie todo.",
    ]){
      rejectPitch({...pitch,game});
      await expect(run()).rejects.toThrow("No fresh episode");
    }
  });
  it("rejects the lucky-card and calculator-timer screenshot ideas even if packaged confidently",async()=>{
    for(const game of ["Deck se teen rounds mein bade card nikalne hain, aur sabse zyada rounds jeetne wala bill se bach jayega.","Calculator par bina dekhe pachaas seconds ka anuman lagakar rokna hai; do rounds mein kam error wala jeetega."]){
      rejectPitch({...pitch,game});
      await expect(run()).rejects.toThrow("No fresh episode");
      expect(generate.mock.calls.some(([request])=>request.prompt.startsWith("You are the independent"))).toBe(false);
    }
  });
  it("does not accept a stamped model draft without the independent review",async()=>{
    generate.mockReset();
    for(let attempt=0;attempt<2;attempt++)generate.mockResolvedValueOnce(respond(storyRoom))
      .mockResolvedValueOnce(respond({candidates:[{...pitch,ideaReviewVersion:2}]}))
      .mockResolvedValueOnce(respond({verdicts:[{...approved,approve:false}]}));
    await expect(run()).rejects.toThrow("No fresh episode");
  });
  it("rejects a missing shoot brief rather than quietly filling generic copy",async()=>{
    generate.mockReset().mockResolvedValue(respond({directions:[{...storyRoom.directions[0],shootBrief:undefined}]}));
    await expect(run()).rejects.toThrow("No fresh episode");
    expect(generate).toHaveBeenCalledTimes(2);
  });
  it("rejects duplicate human premises even when a reviewer approves both games",async()=>{
    const second={...pitch,directionSlot:1,idea:"Subscriber ki pick aaj host ko hara paayegi?",venueSourceId:"p-3",sourceIds:["p-3"],game:"Dono apni food pick ki honest pitch dein; ek veto ke baad alag picks lock. Ek neutral guest dono ko taste karke ek final pick likhe. Guest pehle ek pick dene par agree kare, pass ho toh shuru mat karo. Final pick wala player jeete."};
    generate.mockReset().mockResolvedValueOnce(respond({directions:[storyRoom.directions[0],{...storyRoom.directions[0],game:second.game}]}))
      .mockResolvedValueOnce(respond({candidates:[pitch,second]}))
      .mockResolvedValueOnce(respond({verdicts:[approved,{...approved,slot:1,decisionQuote:"ek veto ke baad alag picks lock",revealQuote:"Final pick wala player jeete."}]}));
    expect((await run()).candidates).toHaveLength(1);
  });
});
