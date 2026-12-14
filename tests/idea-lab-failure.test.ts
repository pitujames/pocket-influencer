import {beforeEach,expect,it,vi} from "vitest";
import {testDNA} from "./fixtures/crew-plan";
import {EpisodeGenerationError} from "@/domain/episode-generation-error";
const state=vi.hoisted(()=>({team:vi.fn(),reads:[] as unknown[][]}));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/current-user",()=>({currentUser:async()=>({id:"synthetic-user"})}));
vi.mock("@/lib/crypto",()=>({decryptSecret:()=>"synthetic-only"}));
vi.mock("@/data/generation-lease",()=>({withGenerationLease:async(_input:unknown,work:()=>Promise<unknown>)=>work()}));
vi.mock("@/integrations/research-contexts",()=>({researchContexts:async()=>({})}));
vi.mock("@/radar/research",()=>({collectRadarEvidence:async()=>({evidence:[],sources:[]})}));
vi.mock("@/research/registry",()=>({researchSources:[]}));
vi.mock("@/crew/memory",()=>({loadCrewMemory:async()=>[],loadPublishedEpisodes:async()=>[],memoryPrompt:()=>""}));
vi.mock("@/data/ai-workbench",()=>({loadChosenAILessons:async()=>""}));
vi.mock("@/radar/team",()=>({runRadarTeam:state.team,isCredentialAIError:()=>false,isUnavailableQuotaError:()=>false,isTemporaryAIError:()=>false}));
vi.mock("@/db/client",()=>({databaseConfigured:true,db:{select:()=>{const q={from:()=>q,where:()=>q,limit:async()=>state.reads.shift()??[]};return q;}}}));
import {shapeOwnIdeaAction} from "@/app/actions/idea-lab";
beforeEach(()=>{state.reads=[[{id:"synthetic-channel",dna:testDNA}],[{provider:"google",model:"synthetic",encryptedKey:"synthetic"}]];state.team.mockReset();});
it.each(["format","empty","timeout"] as const)("does not mislabel a technical %s failure as creative rejection",async kind=>{
 state.team.mockRejectedValueOnce(new EpisodeGenerationError(kind,"Synthetic internal failure","story"));
 const result=await shapeOwnIdeaAction({idea:"A fictional cafe food game between two consenting friends"});
 expect(result.ok).toBe(false);
 if(!result.ok){expect(result.error).not.toContain("challenge creator review pass nahi");expect(result.error).not.toContain("Synthetic internal failure");expect(result.error).toContain("previous ideas are unchanged");}
});
