import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import { buildRadarFallback } from "@/radar/radar-fallback";
import { buildContextDirections } from "@/radar/idea-fallback";
import { gameFamily, inspectRadarCandidate, isGuessingGame } from "@/radar/quality";
import { summarizePlayableGame } from "@/radar/game-summary";

export { isPeopleLedFoodShow } from "@/domain/content-format";

/** The creative copy cannot silently change the playable episode contract. */
export function buildProducerDraft(dna:ChannelDNA,evidence:SourceEvidence[],options:{seedIdea?:string;excludedGames?:string[];excludedVenueKeys?:string[];more?:boolean}={}){
  const byId=new Map(evidence.map(item=>[item.id,item]));
  const families=new Set((options.excludedGames??[]).map(gameFamily));
  let guesses=0;
  const raw=options.seedIdea?buildContextDirections(options.seedIdea,dna).map(direction=>({
    ...direction,audienceNeed:`Viewer ko ${direction.location} par real person ka favourite order aur honest reaction milega.`,
    opportunityGap:"Tumhare current person aur location se episode banta hai; is original game ko live trend ka claim nahi de rahe.",
    angle:"Real recommendation pehle, funny competition se bill ka winner, phir actual food verdict.",
    dnaFit:"Tumhara real participant, uska food choice, clear game aur winner-eats loser-pays format intact hai.",
    format:dna.contentFormat??"People-led food challenge",venueSourceId:"",sourceIds:[] as string[],
    platforms:["youtube" as const,"instagram" as const],origin:"ai_original" as const,queue:"build_next" as const,
    scoreBreakdown:{demand:40,momentum:20,gap:65,dnaFit:90,feasibility:85},confidence:"low" as const,
  })):buildRadarFallback(dna,evidence,{offset:options.more?6:0,excludedVenueKeys:options.excludedVenueKeys});
  return raw.filter(card=>{
    const family=gameFamily(card.game);
    if(families.has(family)||inspectRadarCandidate(card,dna,byId,options.seedIdea).length)return false;
    if(isGuessingGame(card.game)&&guesses++>=1)return false;
    families.add(family);return true;
  }).map(card=>({...card,gameSummary:summarizePlayableGame(card.game)}));
}
