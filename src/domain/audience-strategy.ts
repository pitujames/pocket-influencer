import { z } from "zod";

export const audienceStrategySchema = z.object({
  watch: z.object({ hookReason: z.string().min(8).max(500), progression: z.string().min(8).max(500), payoff: z.string().min(8).max(500) }),
  save: z.object({ applicable: z.boolean(), reason: z.string().min(8).max(500), usefulMoment: z.string().max(500) }),
  share: z.object({ recipient: z.string().min(3).max(200), reason: z.string().min(8).max(500), moment: z.string().min(5).max(500) }),
  experiment: z.object({ change: z.string().min(8).max(500), measure: z.string().min(8).max(500) }),
});
export type AudienceStrategy = z.infer<typeof audienceStrategySchema>;
export const audienceStrategyRules = `Explain watch/save/share choices for THIS channel and locked episode. Watch: why the opening earns attention, how action progresses and what payoff rewards finishing. Save: only a genuine verified reference or practical takeaway; otherwise applicable=false and explain why, with usefulMoment empty. Share: identify a specific audience relationship and truthful moment worth sending. Do not force save/share CTAs. Give one measurable next experiment. These are creative hypotheses, never fixed algorithm weights or promises of reach. Preserve creator facts, DNA language, resources and unscripted conditional outcomes.`;
