import {describe,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {buildGeneralRadarPrompt} from "@/radar/team";
import {inspectRadarPortfolio,type RadarDraft} from "@/radar/quality";
import type {ChannelDNA} from "@/domain/contracts";

const dna:ChannelDNA={channelName:"Build It",niche:"Software tutorials",contentFormat:"Solo screen-recorded experiments",audience:"Beginner developers",languages:["English"],baseLocation:"Thane",regions:["India"],tone:["clear"],pillars:["coding"],promise:"Understand practical trade-offs",avoid:["hype"],resources:{camera:"Screen recorder",teamSize:1,editingLevel:"beginner"}};
const card:RadarDraft={idea:"Can a local backup survive an accidental deletion?",hook:"I deleted my test project. Can this backup restore it?",audienceNeed:"Beginners need a recovery workflow",opportunityGap:"Demonstrate a recovery instead of listing tools",angle:"Controlled demo on disposable test files",whyNow:"An evergreen practical skill, not a claimed trend",dnaFit:"Solo practical software experiment",format:"Screen-recorded demo",participant:"Creator alone",location:"Home studio and screen recording",game:"Create disposable test files, back them up, delete the copies, and demonstrate recovery",stake:"Will the restored files match the originals?",payoff:"Viewer sees a verified recovery and its limitations",sourceIds:[],origin:"ai_original"};
describe("public creator format isolation",()=>{
  it("accepts a solo tutorial without food, a bill, competition or local venue",()=>{
    expect(inspectRadarPortfolio([card],dna,[])).toEqual([]);
  });
  it("does not treat every vlog as a food show",()=>{
    expect(inspectRadarPortfolio([card],{...dna,niche:"Productivity vlog"},[])).toEqual([]);
  });
  it("still rejects fabricated evidence for a non-food creator",()=>{
    expect(inspectRadarPortfolio([{...card,origin:"trend_backed",sourceIds:["invented"]}],dna,[]).join(" ")).toMatch(/not supplied/);
  });
  it("instructs the model to preserve this creator's format rather than apply food mechanics",()=>{
    const prompt=buildGeneralRadarPrompt({dna,evidence:[],excludedIdeas:[],excludedGames:[],excludedVenues:[],issues:[]});
    expect(prompt).toContain("Solo screen-recorded experiments");expect(prompt).toContain("Do not impose food");
    expect(prompt).toContain("Fewer strong proposals are better than filler");
  });
});
