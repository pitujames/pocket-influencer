import type { ChannelDNA,SourceEvidence } from "@/domain/contracts";import type { Platform } from "@/domain/platforms";
export const PUBLIC_RESEARCH_SOURCES=["google_places","google_trends","reddit","gdelt","wikipedia"] as const;
export type PublicResearchSource=(typeof PUBLIC_RESEARCH_SOURCES)[number];
export type ResearchPlatform=Platform|PublicResearchSource;
export const RESEARCH_SOURCE_LABEL:Record<ResearchPlatform,string>={
  youtube:"YouTube",instagram:"Instagram",facebook:"Facebook",threads:"Threads",pinterest:"Pinterest",snapchat:"Snapchat",x:"X",
  google_places:"Google Places",google_trends:"Google Trends",reddit:"Reddit",
  gdelt:"News pulse",wikipedia:"Wikipedia demand",
};
export type SourceHealth={platform:ResearchPlatform;status:"available"|"needs_connection"|"pending_approval"|"no_credits"|"unavailable";reason:string};
export type ResearchContext={dna:ChannelDNA;limit:number;accessToken?:string;externalAccountId?:string};
export interface ResearchSource{platform:ResearchPlatform;health(context?:{accessToken?:string;externalAccountId?:string}):SourceHealth;search(context:ResearchContext):Promise<SourceEvidence[]>}
