import { z } from "zod";
import type { EvidencePlatform } from "./contracts";
import type { Stage } from "./workflow";

const futureDeadline=z.string().datetime({offset:true}).refine(value=>Date.parse(value)>Date.now(),"Choose a future publish target.");

export const radarSelectionSchema = z.object({
  runId: z.string().uuid(),
  candidateId: z.string().min(1).max(200),
});

export const personalIdeaSchema = z.object({
  idea: z.string().trim().min(15, "Give your team a little more detail.").max(2000),
  title: z.string().trim().max(120).optional(),
  deadline: futureDeadline.optional(),
  requestId: z.string().uuid(),
  direction: z.object({jobId:z.string().uuid(),candidateId:z.string().min(1).max(200)}).optional(),
  hookDraft:z.object({jobId:z.string().uuid(),selected:z.number().int().min(0).max(2)}).optional(),
  creativeContext:z.object({facts:z.string().trim().max(1000),duration:z.union([z.literal(15),z.literal(30),z.literal(45),z.literal(60)]),filming:z.enum(["solo_phone","with_filmer"])}).optional(),
}).refine(value=>Number(Boolean(value.direction))+Number(Boolean(value.hookDraft))+Number(Boolean(value.creativeContext))<=1,"Choose one creative starting point for this project.");

export type SelectedIdea = {
  id: string;
  title: string;
  idea: string;
  stage: Stage;
  nextAction: string;
  deadline: string | null;
  sourceKey: string | null;
};

export function toLocalDateTime(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function parseLocalDeadline(value: string): string | null {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.getTime() > Date.now() ? date.toISOString() : null;
}

export function validEvidenceUrl(value: string,platform?:EvidencePlatform) {
  try {
    const url = new URL(value);
    if(url.protocol!=="https:"||url.username||url.password)return false;
    const host=url.hostname.toLowerCase();
    if(host==="localhost"||host.endsWith(".localhost")||/^(?:127\.|10\.|192\.168\.|169\.254\.)/.test(host))return false;
    if(platform==="gdelt")return true;
    const hosts = ["youtube.com", "youtu.be", "instagram.com", "facebook.com", "fb.watch", "threads.net", "threads.com", "pinterest.com", "pin.it", "snapchat.com", "x.com", "twitter.com", "reddit.com", "google.com", "maps.google.com", "wikipedia.org", "wikimedia.org"];
    return hosts.some(allowed=>host===allowed||host.endsWith(`.${allowed}`));
  } catch { return false; }
}
