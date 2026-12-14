import type { ContentPlatform, Platform } from "./platforms";
import type { Stage } from "./workflow";
import type { CrewPlan } from "./crew";
export interface MasterPlan { crew?: CrewPlan; reviewWarnings?: string[]; teamPending?: boolean; audienceStrategy?: import("./audience-strategy").AudienceStrategy; }

export type EvidenceStatus = "live" | "cached" | "unavailable";
export type ConnectionStatus = "connected" | "needs_attention" | "not_connected";

export type EvidencePlatform=Platform|"web"|"google_places"|"google_trends"|"reddit"|"gdelt"|"wikipedia";
export interface SourceEvidence { id: string; platform: EvidencePlatform; url: string; title: string; capturedAt: string; status: EvidenceStatus; excerpt?: string; signalType?: "public_trend"|"account_history"|"search_demand"|"local_opportunity"|"community_question"; geo?: { latitude: number; longitude: number }; distanceKm?: number; locationScope?: "start"|"nearby"|"expanded"; }
export interface ChannelDNA { channelName: string; niche: string; audience: string; languages: string[]; regions: string[]; tone: string[]; pillars: string[]; promise: string; avoid: string[]; contentFormat?: string; episodeFlow?: string; nonNegotiables?: string[]; directCompetitors?: string[]; formatInspirations?: string[]; baseLocation?: string; resources: { camera: string; teamSize: number; editingLevel: "beginner"|"intermediate"|"advanced" }; }
export interface PlatformPackage { platform: ContentPlatform; title: string; hook: string; caption: string; description?: string; keywords: string[]; hashtags: string[]; cta: string; sourceArtifactId: string; people?: import("./release").People; }
export interface PlanTiming { trendStatus: "rising"|"active"|"stable"|"fading"|"evergreen"|"unknown"; trendReason: string; confidence: "low"|"medium"|"high"; basis: "channel_history"|"source_evidence"|"audience_estimate"; basisLabel: string; shootBy: string; publishBy: string; recommendedPublishAt: string; timezone: string; platformSlots: Array<{ platform: ContentPlatform; day: string; time: string; reason: string }>; dailyReminder: { time: string; message: string }; }
export interface PlanSEO { searchIntent: string; primaryKeyword: string; keywordPlan: Array<{ keyword: string; role: "discovery"|"context"|"brand"|"series"; priority: "high"|"medium"|"low" }>; channelKeyword: string; seriesName: string; brandedHashtags: string[]; usageRule: string; }
export interface EngagementLoop { scriptLine: string; scriptPlacement: string; intent: string; matchSignals: string[]; replyGoal: string; sampleReply: string; dmGuidance: string; mode: "draft_only"; writing?: import("./engagement-writing").EngagementWriting; }
export interface MasterPlan { promise: string; language: string; hookOptions: string[]; selectedHook: string; titleOptions: string[]; selectedTitle: string; script: Array<{ time: string; dialogue: string; visual: string }>; shoot: Array<{ order: number; shot: string; camera: string; audio: string; purpose: string }>; edit: { pacing: string; subtitles: string; music: string; sfx: string[] }; packages: PlatformPackage[]; evidenceIds: string[]; timing?: PlanTiming; seo?: PlanSEO; engagement?: EngagementLoop; }
export interface ProjectSnapshot { id: string; title: string; stage: Stage; updatedAt: string; nextAction: string; }
