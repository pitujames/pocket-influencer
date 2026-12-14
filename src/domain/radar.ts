import { z } from "zod";import { PLATFORMS } from "./platforms";
import {shootBriefSchema} from "./idea-quality";
export const RADAR_ORIGINS=["trend_backed","ai_original","evergreen","outlier"] as const;
export const RADAR_QUEUES=["shoot_now","build_next","anytime"] as const;
export const VENUE_STATUSES=["viral_now","rising_local","popular_spot","verified_place"] as const;
export const opportunityScoreSchema=z.object({demand:z.number().min(0).max(100),momentum:z.number().min(0).max(100),gap:z.number().min(0).max(100),dnaFit:z.number().min(0).max(100),feasibility:z.number().min(0).max(100)});
export const radarCandidateSchema=z.object({id:z.string(),idea:z.string().min(3),hook:z.string().min(3).optional(),audienceNeed:z.string().min(3).optional(),opportunityGap:z.string().min(3).optional(),angle:z.string().min(3).optional(),whyNow:z.string().min(3),dnaFit:z.string().min(3),format:z.string().min(2),participant:z.string().min(2).optional(),location:z.string().min(2).optional(),game:z.string().min(3).optional(),gameSummary:z.string().min(8).max(240).optional(),watchFor:z.string().min(20).max(220).optional(),venueFit:z.string().min(20).max(300).optional(),stake:z.string().min(3).optional(),payoff:z.string().min(3).optional(),venueSourceId:z.string().optional(),venueStatus:z.enum(VENUE_STATUSES).optional(),venueReason:z.string().min(3).optional(),platforms:z.array(z.enum(PLATFORMS)).min(1),sourceIds:z.array(z.string()).default([]),origin:z.enum(RADAR_ORIGINS).default("trend_backed"),queue:z.enum(RADAR_QUEUES).default("build_next"),scoreBreakdown:opportunityScoreSchema.optional(),score:z.number().min(0).max(100),confidence:z.enum(["low","medium","high"]),shootBrief:shootBriefSchema.optional(),ideaReviewVersion:z.number().int().positive().optional()});
const radarSourceReportSchema=z.object({platform:z.string(),status:z.enum(["available","needs_connection","pending_approval","no_credits","unavailable"]),reason:z.string(),count:z.number().int().min(0)});
export const radarArtifactSchema=z.object({query:z.string(),generatedAt:z.string(),dnaUpdatedAt:z.string().datetime().optional(),research:z.object({evidenceIds:z.array(z.string()),sources:z.array(radarSourceReportSchema)}).optional(),candidates:z.array(radarCandidateSchema).min(1).max(24)});
export type RadarArtifact=z.infer<typeof radarArtifactSchema>;

export function opportunityScore(values:z.infer<typeof opportunityScoreSchema>,evidenceCount:number,origin:(typeof RADAR_ORIGINS)[number],sourceDiversity=0){
  const weighted=values.demand*.22+values.momentum*.16+values.gap*.23+values.dnaFit*.24+values.feasibility*.15;
  const evidenceAdjustment=origin==="trend_backed"?Math.min(8,evidenceCount*1.25+sourceDiversity*1.75):0;
  const honestyAdjustment=origin!=="trend_backed"&&values.demand>60?-4:0;
  const raw=Math.max(0,Math.min(100,Math.round(weighted+evidenceAdjustment+honestyAdjustment)));
  if(origin!=="trend_backed")return Math.min(78,raw);
  if(sourceDiversity<=1)return Math.min(82,raw);
  return raw;
}
