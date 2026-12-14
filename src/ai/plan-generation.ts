import "server-only";
import { creativeTeamRules, viralScriptAlgorithmRules } from "@/domain/creative-script";
import { requestSignal } from "./request-signal";
import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import { masterPlanDraftSchema, growthLayerDraftSchema } from "@/domain/plan-schema";
import type { AIProviderId } from "./providers";
import type { MasterPlan } from "@/domain/contracts";
import { withStructuredRepair } from "./structured-repair";
import { audienceStrategySchema, audienceStrategyRules } from "@/domain/audience-strategy";

const { packages: _packages, timing: _timing, seo: _seo, engagement: _engagement, ...storyShape } = masterPlanDraftSchema.shape;
const storySchema = z.object({ ...storyShape, audienceStrategy: audienceStrategySchema });

// Small specialist contracts avoid provider schema-complexity failures and let
// the writer focus on the story. Packaging is added by the existing editor next;
// this intermediate result is never a publishable/saved master plan.
export async function generatePlanDraft(input: {
  model: LanguageModel;
  provider: AIProviderId;
  system: string;
  prompt: string;
  includeGrowth?: boolean;
  signal?: AbortSignal;
}) {
  const common = {
    model: input.model,
    maxRetries: 0,
    system: `${input.system}\n${audienceStrategyRules}\n${creativeTeamRules}\n${viralScriptAlgorithmRules}`,
  };

  const story = await withStructuredRepair((repair) =>
    generateObject({
      ...common,
      schema: storySchema,
      abortSignal: requestSignal(35_000, input.signal),
      prompt: `${repair}\n${input.prompt}\nSTORY SPECIALIST ONLY: Return the story, shoot and edit contract engineered according to the VIRAL SCRIPT RETENTION & ENGAGEMENT ALGORITHM. At least 4 distinct timed beats (0-3s pattern interrupt & premise, 3-12s rules/stakes & budget ceiling, escalating micro-curiosity turns, decisive honest payoff before CTAs, relatable friend-tagging share trigger, and next-episode follow prompt). Define executable mechanics. All prose follows primary DNA language.`,
    })
  );

  const growth =
    input.includeGrowth === false
      ? {}
      : (
          await withStructuredRepair((repair) =>
            generateObject({
              ...common,
              schema: growthLayerDraftSchema,
              abortSignal: requestSignal(25_000, input.signal),
              prompt: `${repair}\n${input.prompt}\nGROWTH SPECIALIST ONLY: Return timing, SEO and engagement for this LOCKED STORY. Do not change it. engagement.scriptLine must be copied verbatim from its dialogue. No invented audience data; current time ${new Date().toISOString()}.\nSTORY:${JSON.stringify(story.object)}`,
            })
          )
        ).object;

  const object: MasterPlan = { ...story.object, ...growth, packages: [] };
  return { object };
}
