import type {ChannelDNA} from "./contracts";
import type {DNAResearch} from "./channel-intelligence";
import {researchTitleMatchesDNA} from "@/research/query-plan";
import {isPeopleLedFoodShow} from "./content-format";

/** Also applies to already-saved provider responses, without mutating history,
 * refreshing timestamps, spending quota or presenting metadata as footage. */
export function filterDNAResearch(research:DNAResearch,dna:ChannelDNA,ownCreatorId?:string|null):DNAResearch{
  const videos=research.videos.filter(video=>video.creatorId!==ownCreatorId&&researchTitleMatchesDNA(dna,video.title));
  const creators=new Set(videos.map(video=>video.creatorId));
  const removed=research.videos.length-videos.length;
  return {...research,formatIntent:isPeopleLedFoodShow(dna)?"people_food_challenge":"general",videos,comparisons:research.comparisons.filter(video=>creators.has(video.creatorId)),warnings:[...new Set([...research.warnings,...(removed?[`${removed} search matches excluded: own-channel uploads or titles without a clear niche topic. No replacement references were invented.`]:[])])].slice(0,8)};
}
