import {describe,it,expect} from "vitest";
import {materializeDirection} from "@/domain/reviewed-direction";
import {buildIdeaHandoff,selectedDirectionText,planIdeaContext} from "@/domain/idea-handoff";
import type {SourceEvidence} from "@/domain/contracts";

const source:SourceEvidence={id:"real-source",platform:"youtube",title:"A real video",url:"https://youtube.com/watch?v=test",capturedAt:new Date().toISOString(),status:"live",signalType:"public_trend"};
const draft={idea:"A specific original episode",hook:"Will this actually work?",whyNow:"Evergreen creator experiment",dnaFit:"Fits a hands-on creator",format:"Experiment",participant:"Creator alone",location:"Home studio",game:"Build two versions and compare the same task",stake:"Which method saves time?",payoff:"Show the measured difference",watchFor:"The first moment the simpler version breaks",venueFit:"A controlled home setup keeps comparison fair",platforms:["youtube"],sourceIds:[],origin:"ai_original",queue:"build_next",confidence:"low",scoreBreakdown:{demand:30,momentum:20,gap:65,dnaFit:90,feasibility:80}};
describe("reviewed Idea Lab handoff",()=>{
  it("recovers full saved Radar context for old headline-only projects without duplicating it",()=>{
    const candidate=materializeDirection(draft,[]);
    const context=planIdeaContext(candidate.idea,candidate);
    expect(context).toContain(draft.game);
    expect(context).toContain(draft.location);
    expect(context).toContain(draft.stake);
    expect(planIdeaContext(context,candidate)).toBe(context);
    expect(planIdeaContext("Original idea",{game:"unvalidated"})).toBe("Original idea");
  });
  it("materializes raw model drafts without trusting model identity or score",()=>{
    const a=materializeDirection({...draft,id:"forged",score:100},[]);
    const b=materializeDirection(draft,[]);
    expect(a.id).not.toBe("forged");expect(a.id).not.toBe(b.id);expect(a.score).toBeGreaterThan(0);expect(a.score).toBeLessThan(100);
  });
  it("rejects fabricated citations and uncited trend claims",()=>{
    expect(()=>materializeDirection({...draft,sourceIds:["fake"]},[source])).toThrow(/unavailable/);
    expect(()=>materializeDirection({...draft,origin:"trend_backed"},[])).toThrow(/requires evidence/);
  });
  it("keeps full selected direction and only its cited evidence",()=>{
    const candidate=materializeDirection({...draft,origin:"trend_backed",sourceIds:[source.id]},[source]);
    const result=buildIdeaHandoff(candidate,[source,{...source,id:"unrelated"}]);
    expect(result.evidence).toEqual([source]);expect(result.handoff.game).toBe(draft.game);
    expect(result.handoff.watchFor).toBe(draft.watchFor);expect(result.handoff.venueFit).toBe(draft.venueFit);
    expect(selectedDirectionText("My raw thought",candidate)).toContain("proposed, not filmed results");
    expect(selectedDirectionText("My raw thought",candidate)).toContain(draft.payoff);
  });
});
