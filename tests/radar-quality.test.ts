import {describe,expect,it} from "vitest";
import type {ChannelDNA,SourceEvidence} from "@/domain/contracts";
import {inspectRadarCandidate,inspectRadarPortfolio,type RadarDraft} from "@/radar/quality";

const dna:ChannelDNA={channelName:"Taste & Dare",contentFormat:"People-led food challenge game show",niche:"Local food challenges with real people",audience:"Young food lovers",languages:["Hinglish"],baseLocation:"Thane",regions:["Thane"],episodeFlow:"Person chooses a favourite place, plays a game, winner eats and loser pays.",nonNegotiables:["participant","exact game","winner and loser"],tone:["funny"],pillars:["friends","followers","random people"],promise:"Real challenge and payoff every time",avoid:["dangerous eating"],resources:{camera:"Phone",teamSize:3,editingLevel:"beginner"}};
const evidence:SourceEvidence={id:"source-1",platform:"google_places",url:"https://maps.google.com/test",title:"Mr Sandwich · Chendani, Thane",capturedAt:new Date().toISOString(),status:"live",signalType:"local_opportunity"};
const good:RadarDraft={idea:"Thane mein follower ke favourite sandwich spot par word-trap bill battle",hook:"Favourite sandwich samjha, banned word bola toh bill tera hai!",audienceNeed:"Log real follower ke saath local food aur mazedaar competition dekhna chahte hain.",opportunityGap:"Normal reviews mein game, clear stake aur real reaction ka maza nahi hai.",angle:"Follower apni favourite jagah choose karega aur creator uske saath word-trap round khelega.",whyNow:"Thane mein local sandwich option ka verified Places signal mila hai.",dnaFit:"Isme real follower, uski jagah, exact game aur winner-eats loser-pays payoff hai.",format:"people-led food game",participant:"Taste & Dare follower",location:"Mr Sandwich, Chendani, Thane",game:"Actual sandwich ke naam ka ek word banned rakho; favourite order explain karte waqt word bolne par opponent ko point. Roles swap, best of three, tie replay.",stake:"Actual chosen food ka pehle agreed bill cap",payoff:"Winner khayega aur loser bill bharega",venueSourceId:"source-1",sourceIds:["source-1"],origin:"trend_backed"};

describe("Radar hard quality gate",()=>{
  it("accepts a concrete DNA-fit evidenced challenge",()=>expect(inspectRadarCandidate(good,dna,new Map([[evidence.id,evidence]]))).toEqual([]));
  it("rejects English-only creator copy, vague games and unsafe eating",()=>{
    const issues=inspectRadarCandidate({...good,audienceNeed:"People want local food entertainment",angle:"A creator visits a local place",game:"simple game",hook:"Finish the spiciest plate in 20 seconds",venueSourceId:undefined,sourceIds:[],origin:"ai_original"},dna,new Map());
    expect(issues.join(" ")).toMatch(/Hinglish/);expect(issues.join(" ")).toMatch(/vague/);expect(issues.join(" ")).toMatch(/unsafe/);
  });
  it("rejects repeated mechanics and portfolios that abandon the start location",()=>{
    const copies=Array.from({length:8},(_,index)=>({...good,idea:`Idea ${index} Thane mein hai`}));
    expect(inspectRadarPortfolio(copies,dna,[evidence]).join(" ")).toMatch(/repeats game mechanics/);
    expect(inspectRadarPortfolio(copies.map(item=>({...item,idea:item.idea.replace("Thane","Mumbai"),location:"Mumbai"})),dna,[evidence]).join(" ")).toMatch(/centred on Thane/);
  });
  it("treats rock-paper and stone-paper as one game family and rejects unsupported hype",()=>{
    const variants=Array.from({length:6},(_,index)=>({...good,idea:`Thane mein idea ${index} hai`,game:index%2?"Stone-paper-scissors best of three khelo":"Rock-paper-scissors best of three khelo"}));
    expect(inspectRadarPortfolio(variants,dna,[evidence]).join(" ")).toMatch(/repeats game mechanics/);
    expect(inspectRadarCandidate({...good,idea:"Thane ke legendary sandwich spot par follower ke saath khelo"},dna,new Map([[evidence.id,evidence]])).join(" ")).toMatch(/unsupported hype/);
    expect(inspectRadarCandidate({...good,game:"Rock-paper-scissors best of three khelo"},dna,new Map([[evidence.id,evidence]]),"Mast Punjab mein ek person mila").join(" ")).toMatch(/too generic/);
  });
  it("allows a viral venue label only with cross-source evidence",()=>{
    const youtube:SourceEvidence={id:"youtube-1",platform:"youtube",url:"https://youtube.com/watch?v=1",title:"Mr Sandwich Chendani viral challenge",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"4,000 views/day"};
    const supported={...good,idea:"Thane mein viral sandwich spot par follower ke saath bill game",whyNow:"Yeh venue abhi viral hai aur exact public signals mile hain.",venueStatus:"viral_now" as const,sourceIds:[evidence.id,youtube.id]};
    expect(inspectRadarCandidate(supported,dna,new Map([[evidence.id,evidence],[youtube.id,youtube]]))).toEqual([]);
    expect(inspectRadarCandidate({...supported,sourceIds:[evidence.id]},dna,new Map([[evidence.id,evidence]])).join(" ")).toMatch(/unsupported hype/);
  });
  it("rejects a competitor-gap claim unless that card cites the competitor signal",()=>{
    const competitiveDna={...dna,directCompetitors:["Local Rival — YouTube @localrival"]};
    expect(inspectRadarCandidate({...good,opportunityGap:"Competitor scan mein exact game missing hai."},competitiveDna,new Map([[evidence.id,evidence]])).join(" ")).toMatch(/does not cite/);
    const rival:SourceEvidence={id:"rival-1",platform:"youtube",url:"https://youtube.com/watch?v=rival",title:"Local Rival recent food video",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend",excerpt:"Matched: @localrival recent videos Thane"};
    expect(inspectRadarCandidate({...good,opportunityGap:"Competitor scan mein exact game missing hai.",sourceIds:[evidence.id,rival.id]},competitiveDna,new Map([[evidence.id,evidence],[rival.id,rival]]))).toEqual([]);
  });
  it("rejects a ₹500 multi-item or staff-run game at a vada-pav stall",()=>{
    const stall:SourceEvidence={...evidence,id:"vada",title:"Gajanan Vada Pav · Naupada, Thane"};
    const card={...good,location:"Gajanan Vada Pav, Naupada, Thane",venueSourceId:"vada",sourceIds:["vada"],idea:"Thane mein follower ke saath Gajanan Vada Pav par khelo"};
    const issues=inspectRadarCandidate({...card,game:"Staff teen menu items lock karega; target ke sabse paas guess karne wala jeetega.",stake:"₹500 ka food order"},dna,new Map([[stall.id,stall]])).join(" ");
    expect(issues).toMatch(/₹500/);
    expect(issues).toMatch(/multi-item menu/);
    expect(issues).toMatch(/staff participation/);
  });
  it("rejects controlled answers, fake ingredient scoring and unrelated generic games",()=>{
    for(const game of ["Person predict karega tum taste ko 1–5 score doge. Do matches par woh jeete.","Host ke number ke jo closest hoga woh jeete, dono number 1 se 50 likho.","Exact ingredient guess karo; accurate player jeete.","Thumb wrestling best of three, jo jeete woh food khaye."]){
      expect(inspectRadarCandidate({...good,game},dna,new Map([[evidence.id,evidence]])).length).toBeGreaterThan(0);
    }
    expect(inspectRadarCandidate({...good,stake:"₹800 ka biryani order"},dna,new Map([[evidence.id,evidence]])).join(" ")).toMatch(/exact rupee amount/);
  });
  it("rejects six differently worded guessing games, not only identical text",()=>{
    const guesses=["secret order teen sawaal", "dish ko pehchaan kar jeeto", "do sach ek jhooth guess", "bill ka andaaza", "reaction prediction", "masala guess"].map((game,index)=>({...good,idea:`Thane mein idea ${index} hai`,game:`${game}; correct answer par winner khayega aur loser bill bharega.`}));
    expect(inspectRadarPortfolio(guesses,dna,[evidence]).join(" ")).toMatch(/too many guess/);
  });
});
