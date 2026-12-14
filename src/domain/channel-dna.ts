import { z } from "zod";

const list = z.array(z.string().trim().min(1)).min(1);

export const channelDNASchema = z.object({
  channelName: z.string().trim().min(2, "Channel name is required").max(80),
  contentFormat: z.string().trim().min(10, "Describe what kind of show you make").max(240),
  niche: z.string().trim().min(10, "Describe your niche a little more clearly").max(500),
  audience: z.string().trim().min(10, "Describe who should care about your content").max(500),
  languages: list.max(5), regions: list.max(1), tone: list.max(8),
  baseLocation: z.string().trim().min(2, "Add the location where Radar should start").max(100),
  episodeFlow: z.string().trim().min(30, "Explain your usual video flow in a little more detail").max(1200),
  nonNegotiables: list.min(2).max(8),
  pillars: list.min(3).max(5),
  directCompetitors: z.array(z.string().trim().min(2).max(120)).max(5).optional(),
  formatInspirations: z.array(z.string().trim().min(2).max(120)).max(5).optional(),
  promise: z.string().trim().min(10, "Add a clear viewer promise").max(500),
  avoid: list.max(10),
  resources: z.object({ camera: z.string().trim().min(2).max(100), teamSize: z.number().int().min(1).max(50), editingLevel: z.enum(["beginner", "intermediate", "advanced"]) }),
});
export type ChannelDNAInput = z.infer<typeof channelDNASchema>;
export function splitList(value: string) { return [...new Set(value.split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean))]; }

export function channelDNAError(path: PropertyKey[], fallback?: string) {
  const field = String(path[0] ?? "");
  if (field === "pillars") return "Add at least 3 content pillars (maximum 5).";
  if (field === "languages") return "Add at least one language your audience uses.";
  if (field === "regions") return "Add at least one main audience region.";
  if (field === "baseLocation") return "Add the location where Radar should start looking.";
  if (field === "contentFormat") return "Describe the kind of show you make in one clear line.";
  if (field === "episodeFlow") return "Briefly explain who appears, what happens, and how the video ends.";
  if (field === "nonNegotiables") return "Add at least two things every idea must include.";
  if (field === "directCompetitors") return "Add no more than 5 direct competitors.";
  if (field === "formatInspirations") return "Add no more than 5 format inspirations.";
  if (field === "tone") return "Add at least one word that describes your tone.";
  if (field === "avoid") return "Add at least one thing your channel should never become.";
  if (field === "resources") return "Check your camera, team size and editing level.";
  return fallback && !/expected|invalid_type|too_(?:small|big)/i.test(fallback) ? fallback : "Check the highlighted Channel DNA fields.";
}
