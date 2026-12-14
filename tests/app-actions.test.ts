import {beforeEach,describe,expect,it,vi} from "vitest";
// Claim SQL and overlapping requests are tested with the real local database.
vi.mock("@/data/generation-lease",()=>({withGenerationLease:async(_input:unknown,work:()=>Promise<unknown>)=>work()}));
import {testDNA,testPlan} from "./fixtures/crew-plan";
import {PgDialect} from "drizzle-orm/pg-core";
const state=vi.hoisted(()=>({user:{id:"owner"} as {id:string}|null,reads:[] as any[][],writes:[] as any[],filters:[] as any[],events:[] as string[],research:vi.fn(),crew:vi.fn(),savePlan:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("next/headers",()=>({headers:async()=>new Headers()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/auth",()=>({auth:{api:{getSession:async()=>state.user?{user:state.user}:null}}}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>state.user}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"test-only"}));
vi.mock("@/crew/team",()=>({buildCrewPlan:state.crew}));
vi.mock("@/crew/memory",()=>({loadCrewMemory:async()=>[],memoryPrompt:()=>""}));
vi.mock("@/data/plan-revisions",()=>({savePlanRevision:state.savePlan}));
vi.mock("@/integrations/research-contexts",()=>({researchContexts:async()=>({})}));
vi.mock("@/radar/research",()=>({collectRadarEvidence:state.research}));
vi.mock("@/research/registry",()=>({researchSources:[]}));
vi.mock("@/research/public",()=>({resolveVenueBuzzPlaces:async()=>[]}));
vi.mock("@/radar/team",()=>({runRadarTeam:vi.fn(),isCredentialAIError:()=>false,isTemporaryAIError:()=>false,isUnavailableQuotaError:()=>false}));
vi.mock("@/db/client",()=>{
  const db={
    select:()=>{const chain:any={from:()=>chain,innerJoin:()=>chain,where:(filter:any)=>{state.filters.push(filter);return chain;},orderBy:()=>chain,limit:async()=>state.reads.shift()??[]};return chain;},
    execute:async()=>{state.events.push("lock");},
    update:()=>({set:(value:any)=>({where:async()=>{state.writes.push(value);state.events.push("update");}})}),
    insert:()=>({values:(value:any)=>{state.writes.push(value);state.events.push("insert");return{returning:async()=>[{id:"new-channel"}]};}}),
    transaction:async(fn:any):Promise<any>=>fn(db),
  };
  return{databaseConfigured:true,db};
});
import {saveFoundationAction} from "@/app/actions/foundation";
import {alignCrewAction} from "@/app/actions/crew";
import {approvePlanAction} from "@/app/actions/plan";
import {refreshRadarAction} from "@/app/actions/radar";
import {selectRadarIdeaAction} from "@/app/actions/projects";
import {channelDNASchema} from "@/domain/channel-dna";
const projectId="6dd70d6c-95e6-4e90-987e-9e66cb0df761",artifactId="7373d02b-cbd3-41b6-945d-4d5aac8f6551";
const dna={...testDNA,niche:"People-led food challenges",baseLocation:"Nashik",episodeFlow:"A friend chooses a favourite spot and we play a fair game for the bill.",nonNegotiables:["Consent first","Observable scoring"],pillars:["Friends","Followers","Guests"]};
beforeEach(()=>{state.user={id:"owner"};state.reads=[];state.writes=[];state.filters=[];state.events=[];vi.clearAllMocks();state.crew.mockResolvedValue({manager:{nextMove:"Review the brief"}});state.savePlan.mockResolvedValue({ok:true,artifactId:"saved"});});
describe("real server-action workflows without provider requests",()=>{
  it("cannot approve a saved story with an unfinished specialist handoff",async()=>{
    state.reads=[[{revision:3}],[{id:artifactId,payload:{...testPlan,teamPending:true}}]];
    expect(await approvePlanAction({projectId,artifactId})).toMatchObject({ok:false,error:expect.stringContaining("specialist team brief")});
    expect(state.writes).toHaveLength(0);
  });
  it("keeps the saved story intact if specialist generation fails",async()=>{
    state.reads=[[{project:{id:projectId,revision:3,channelId:"channel",originalIdea:"Test idea"},dna}],[{id:artifactId,payload:{...testPlan,teamPending:true}}],[{provider:"google",encryptedKey:"test",model:"test-model"}],[]];
    state.crew.mockRejectedValueOnce(new Error("provider unavailable"));
    expect(await alignCrewAction({projectId,artifactId})).toMatchObject({ok:false,error:expect.stringContaining("team brief only")});
    expect(state.savePlan).not.toHaveBeenCalled();
    expect(state.writes).toHaveLength(0);
  });
  it("distinguishes a provider rate limit from a lost team handoff",async()=>{
    state.reads=[[{project:{id:projectId,revision:3,channelId:"channel",originalIdea:"Test idea"},dna}],[{id:artifactId,payload:{...testPlan,teamPending:true}}],[{provider:"google",encryptedKey:"test",model:"test-model"}],[]];
    state.crew.mockRejectedValueOnce(Object.assign(new Error("provider limited this request"),{statusCode:429}));
    expect(await alignCrewAction({projectId,artifactId})).toMatchObject({ok:false,error:expect.stringContaining("rate-limiting")});
    expect(state.savePlan).not.toHaveBeenCalled();
    expect(state.writes).toHaveLength(0);
  });
  it("blocks signed-out DNA writes",async()=>{state.user=null;expect(await saveFoundationAction(dna)).toMatchObject({ok:false});expect(state.writes).toHaveLength(0);});
  it("locks first-time DNA creation and updates the existing channel on retry",async()=>{
    expect(await saveFoundationAction(dna)).toEqual({ok:true,channelId:"new-channel"});
    state.reads=[[{id:"new-channel"}]];
    expect(await saveFoundationAction({...dna,channelName:"Updated channel"})).toEqual({ok:true,channelId:"new-channel"});
    expect(state.events).toEqual(["lock","insert","lock","update"]);
    expect(state.writes[1].name).toBe("Updated channel");
  });
  it("does not build a team brief from a stale visible plan",async()=>{
    state.reads=[[{project:{id:projectId,revision:3,channelId:"channel"},dna}],[{id:"different-plan",payload:testPlan}]];
    expect(await alignCrewAction({projectId,artifactId})).toMatchObject({ok:false,error:expect.stringContaining("changed")});
    expect(state.crew).not.toHaveBeenCalled();expect(state.savePlan).not.toHaveBeenCalled();
  });
  it("does not invalidate ideas when unchanged DNA is saved again",async()=>{
    state.reads=[[{id:"channel",dna:channelDNASchema.parse(dna)}]];
    expect(await saveFoundationAction(dna)).toEqual({ok:true,channelId:"channel"});
    expect(state.writes).toHaveLength(0);expect(state.events).toEqual(["lock"]);
  });
  it("rejects old-DNA Radar expansion before any paid or free provider calls",async()=>{
    const payload={query:"test",generatedAt:"2026-10-14T10:05:00Z",dnaUpdatedAt:"2026-10-14T09:00:00Z",candidates:[{id:"candidate",idea:"A tested episode",whyNow:"A real opportunity",dnaFit:"Fits the show",format:"Challenge",platforms:["youtube"],sourceIds:[],origin:"ai_original",score:60,confidence:"low"}]};
    state.reads=[[{id:"channel",dna,updatedAt:new Date("2026-10-14T10:00:00Z")}],[{id:artifactId,payload}]];
    expect(await refreshRadarAction({mode:"more",runId:artifactId})).toMatchObject({ok:false,error:expect.stringContaining("DNA changed")});
    expect(state.research).not.toHaveBeenCalled();expect(state.writes).toHaveLength(0);
  });
  it("cannot select an old-DNA idea by calling the server directly",async()=>{
    state.reads=[[{channel:{id:"channel",updatedAt:new Date("2026-10-14T10:00:00Z")},run:{id:artifactId,payload:{query:"test",generatedAt:"2026-10-14T09:00:00Z",candidates:[{id:"candidate",idea:"A tested episode",whyNow:"A real opportunity",dnaFit:"Fits the show",format:"Challenge",platforms:["youtube"],sourceIds:[],origin:"ai_original",score:60,confidence:"low"}]}}}]];
    expect(await selectRadarIdeaAction({runId:artifactId,candidateId:"candidate"})).toMatchObject({ok:false,error:expect.stringContaining("latest DNA")});
    expect(state.writes).toHaveLength(0);
  });
  it("blocks legacy food ideas at the server before creating a project",async()=>{
    const payload={query:"test",generatedAt:"2026-10-14T11:00:00Z",candidates:[{id:"candidate",idea:"Dost ke saath calculator timer game",whyNow:"Ek local idea hai.",dnaFit:"Yeh show ke liye hai.",format:"Food challenge",platforms:["youtube"],sourceIds:[],origin:"ai_original",score:60,confidence:"low"}]};
    state.reads=[[{channel:{id:"channel",dna,updatedAt:new Date("2026-10-14T10:00:00Z")},run:{id:artifactId,payload}}]];
    expect(await selectRadarIdeaAction({runId:artifactId,candidateId:"candidate"})).toMatchObject({ok:false,error:expect.stringContaining("shoot-worthy review")});
    expect(state.writes).toHaveLength(0);
  });
  it("does not spend research to append ideas to a legacy-quality batch",async()=>{
    const payload={query:"test",generatedAt:"2026-10-14T11:00:00Z",candidates:[{id:"candidate",idea:"Dost ke saath calculator timer game",whyNow:"Ek local idea hai.",dnaFit:"Yeh show ke liye hai.",format:"Food challenge",platforms:["youtube"],sourceIds:[],origin:"ai_original",score:60,confidence:"low"}]};
    state.reads=[[{id:"channel",dna,updatedAt:new Date("2026-10-14T10:00:00Z")}],[{id:artifactId,payload}]];
    expect(await refreshRadarAction({mode:"more",runId:artifactId})).toMatchObject({ok:false,error:expect.stringContaining("shoot-worthy review")});
    expect(state.research).not.toHaveBeenCalled();expect(state.writes).toHaveLength(0);
  });
  it("passes the expected project revision to the safe handoff writer",async()=>{
    state.reads=[[{project:{id:projectId,revision:3,channelId:"channel",originalIdea:"Test idea"},dna}],[{id:artifactId,payload:testPlan,revision:2}],[{provider:"google",encryptedKey:"test",model:"test-model"}]];
    expect(await alignCrewAction({projectId,artifactId})).toMatchObject({ok:true});
    expect(state.savePlan).toHaveBeenCalledWith(expect.objectContaining({projectId,expectedRevision:3}));
    expect(state.savePlan.mock.calls[0][0].plan.teamPending).toBe(false);
    expect(state.writes).toHaveLength(0);
    expect(state.crew.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    expect(new PgDialect().sqlToQuery(state.filters[0]).params).toContain(projectId);
  });
  it("rejects invalid Radar input without hitting storage or APIs",async()=>{
    expect(await refreshRadarAction({mode:"more",runId:"not-uuid"})).toMatchObject({ok:false});expect(state.filters).toHaveLength(0);
  });
  it("does not spend research requests when no active AI is connected",async()=>{
    state.reads=[[{id:"channel",dna}],[],[]];
    expect(await refreshRadarAction()).toMatchObject({ok:false,error:expect.stringContaining("AI Brain")});expect(state.research).not.toHaveBeenCalled();
  });
  it("returns a recoverable failure when a research service throws",async()=>{
    state.reads=[[{id:"channel",dna}],[],[{provider:"google",model:"test",encryptedKey:"test"}]];
    state.research.mockRejectedValue(new Error("upstream disconnected"));
    await expect(refreshRadarAction()).resolves.toMatchObject({ok:false});expect(state.writes).toHaveLength(0);
  });
});
