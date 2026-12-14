import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import { aiConnections, channels, evidence, radarRuns } from "@/db/schema";
import { isPeopleLedFoodShow } from "@/domain/content-format";
import { currentUser } from "@/lib/current-user";
import { researchSources } from "@/research/registry";
import { radarArtifactSchema } from "@/domain/radar";
import { matchesDNARevision } from "@/domain/dna-revision";
import type { SourceEvidence } from "@/domain/contracts";
import type { SourceHealth } from "@/research/types";
import { researchContexts } from "@/integrations/research-contexts";

export type RadarWorkspaceData = {
  health: SourceHealth[];
  run: { id: string; payload: ReturnType<typeof radarArtifactSchema.parse> } | null;
  evidence: Array<{ id: string; payload: SourceEvidence; expiresAt?:string|null }>;
  signedIn: boolean;
  channel: { name: string; languages: string[]; regions: string[]; foodChallenge?:boolean } | null;
  brainReady: boolean;
  dnaChanged: boolean;
};

export async function loadRadar(): Promise<RadarWorkspaceData> {
  const result: RadarWorkspaceData = {
    health: researchSources.map(source => source.health()), run: null, evidence: [],
    signedIn: false, channel: null, brainReady: false, dnaChanged: false,
  };
  if (!databaseConfigured) return result;
  const user = await currentUser();
  if (!user) return result;
  result.signedIn = true;
  const [[channel], [brain]] = await Promise.all([
    db.select().from(channels).where(eq(channels.userId, user.id)).limit(1),
    db.select({ id: aiConnections.id }).from(aiConnections)
      .where(and(eq(aiConnections.userId, user.id), eq(aiConnections.primary, true), eq(aiConnections.status, "connected"))).limit(1),
  ]);
  result.brainReady = Boolean(brain);
  if (!channel) return result;
  const contexts = await researchContexts(user.id, channel.id);
  result.health = researchSources.map(source => source.health(contexts[source.platform]));
  result.channel = { foodChallenge:isPeopleLedFoodShow(channel.dna), name: channel.name, languages: channel.dna.languages, regions: channel.dna.regions };
  const [run] = await db.select().from(radarRuns).where(eq(radarRuns.channelId, channel.id)).orderBy(desc(radarRuns.createdAt)).limit(1);
  if (!run) return result;
  const validated = radarArtifactSchema.safeParse(run.payload);
  if (!validated.success) return result;
  result.run = { id: run.id, payload: validated.data };
  result.dnaChanged = !matchesDNARevision(validated.data, channel.updatedAt);
  const ids = [...new Set([...validated.data.candidates.flatMap(candidate => candidate.sourceIds),...(validated.data.research?.evidenceIds??[])])];
  if (ids.length){const rows=await db.select({ id: evidence.id, payload: evidence.payload,expiresAt:evidence.expiresAt })
    .from(evidence).where(and(eq(evidence.channelId, channel.id), inArray(evidence.id, ids)));result.evidence=rows.map(row=>({...row,expiresAt:row.expiresAt?.toISOString()??null}));}
  return result;
}
