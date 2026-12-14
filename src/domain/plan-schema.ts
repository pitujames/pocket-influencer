import { z } from "zod";
import { CONTENT_PLATFORMS } from "./platforms";
import { crewSchema } from "./crew";
import { audienceStrategySchema } from "./audience-strategy";
import {engagementWritingSchema} from "./engagement-writing";

const platform=z.enum(CONTENT_PLATFORMS);
export const growthLayerSchema=z.object({
  timing:z.object({
    trendStatus:z.enum(["rising","active","stable","fading","evergreen","unknown"]),trendReason:z.string().min(10),confidence:z.enum(["low","medium","high"]),
    basis:z.enum(["channel_history","source_evidence","audience_estimate"]),basisLabel:z.string().min(5),shootBy:z.string().datetime({offset:true}),publishBy:z.string().datetime({offset:true}),recommendedPublishAt:z.string().datetime({offset:true}),timezone:z.string().min(3),
    platformSlots:z.array(z.object({platform,day:z.string().min(3),time:z.string().min(3),reason:z.string().min(8)})).length(6),dailyReminder:z.object({time:z.string().min(3),message:z.string().min(8)}),
  }).superRefine((value,ctx)=>{const found=new Set(value.platformSlots.map(item=>item.platform));for(const required of CONTENT_PLATFORMS)if(!found.has(required))ctx.addIssue({code:"custom",message:`Missing ${required} timing`,path:["platformSlots"]})}),
  seo:z.object({searchIntent:z.string().min(8),primaryKeyword:z.string().min(2),keywordPlan:z.array(z.object({keyword:z.string().min(2),role:z.enum(["discovery","context","brand","series"]),priority:z.enum(["high","medium","low"])})).min(4).max(10),channelKeyword:z.string().min(2),seriesName:z.string().min(2),brandedHashtags:z.array(z.string().min(2)).min(1).max(3),usageRule:z.string().min(10)}),
  engagement:z.object({scriptLine:z.string().min(5),scriptPlacement:z.string().min(3),intent:z.string().min(5),matchSignals:z.array(z.string().min(2)).min(3).max(10),replyGoal:z.string().min(8),sampleReply:z.string().min(5),dmGuidance:z.string().min(8),mode:z.literal("draft_only"),writing:engagementWritingSchema.optional()}),
});
// Fresh generation must explain its engagement choices. Saved older projects
// and connector clients remain readable without silently changing their plans.
export const engagementDraftSchema=growthLayerSchema.shape.engagement.safeExtend({writing:engagementWritingSchema});
export const growthLayerDraftSchema=growthLayerSchema.safeExtend({engagement:engagementDraftSchema});
export const masterPlanSchema=z.object({
  audienceStrategy:audienceStrategySchema.optional(),
  reviewWarnings:z.array(z.string()).max(60).optional(),
  teamPending:z.boolean().optional(),
  crew:crewSchema.optional(),
  promise:z.string().min(10),language:z.string().min(2),
  hookOptions:z.array(z.string().min(5)).min(3).max(5),selectedHook:z.string().min(5),
  titleOptions:z.array(z.string().min(5)).min(3).max(5),selectedTitle:z.string().min(5),
  script:z.array(z.object({time:z.string(),dialogue:z.string(),visual:z.string()})).min(4).max(24),
  shoot:z.array(z.object({order:z.number().int().positive(),shot:z.string(),camera:z.string(),audio:z.string(),purpose:z.string()})).min(4),
  edit:z.object({pacing:z.string(),subtitles:z.string(),music:z.string(),sfx:z.array(z.string())}),
  packages:z.array(z.object({platform,title:z.string(),hook:z.string(),caption:z.string(),description:z.string().optional(),keywords:z.array(z.string()),hashtags:z.array(z.string()),cta:z.string(),sourceArtifactId:z.string()})).length(6),
  evidenceIds:z.array(z.string()),
  timing:growthLayerSchema.shape.timing.optional(),seo:growthLayerSchema.shape.seo.optional(),engagement:growthLayerSchema.shape.engagement.optional(),
}).superRefine((value,ctx)=>{const found=new Set(value.packages.map(item=>item.platform));for(const required of CONTENT_PLATFORMS)if(!found.has(required))ctx.addIssue({code:"custom",message:`Missing ${required} package`,path:["packages"]})});

// Specialists are generated separately. Including their nested schema in the first
// request exceeds structured-output complexity on some connected providers.
const {crew: _crew, reviewWarnings: _reviewWarnings, teamPending: _teamPending, ...draftShape} = masterPlanSchema.shape;
export const masterPlanDraftSchema = z.object(draftShape).superRefine((value,ctx)=>{
  const found=new Set(value.packages.map(item=>item.platform));
  for(const required of CONTENT_PLATFORMS)if(!found.has(required))ctx.addIssue({code:"custom",message:`Missing ${required} package`,path:["packages"]});
});
