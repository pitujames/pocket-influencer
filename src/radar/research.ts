import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import type { ResearchContexts } from "@/integrations/research-contexts";
import type { ResearchPlatform, ResearchSource, SourceHealth } from "@/research/types";

export type RadarSourceReport = SourceHealth & { count: number };

export type RadarResearchResult = {
  evidence: SourceEvidence[];
  sources: RadarSourceReport[];
};

function normalized(value: string) {
  return value.toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function usableEvidence(item: SourceEvidence) {
  if (!item.id || !item.title.trim() || item.status === "unavailable") return false;
  try {
    const url = new URL(item.url);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function boundedSource<T>(promise: Promise<T>, milliseconds: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([promise, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("RESEARCH_SOURCE_TIMEOUT")), milliseconds);
    })]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Collect real connected-source evidence without letting one platform break the Radar. */
export async function collectRadarEvidence({
  dna,
  contexts,
  sources,
  perSourceLimit = 12,
  totalLimit = 96,
  sourceTimeoutMs = 35_000,
}: {
  dna: ChannelDNA;
  contexts: ResearchContexts;
  sources: ResearchSource[];
  perSourceLimit?: number;
  totalLimit?: number;
  sourceTimeoutMs?: number;
}): Promise<RadarResearchResult> {
  const reports = new Map<ResearchPlatform, RadarSourceReport>();
  const available = sources.filter(source => {
    const sourceHealth = source.health(contexts[source.platform]);
    reports.set(source.platform, { ...sourceHealth, count: 0 });
    return sourceHealth.status === "available";
  });

  const settled = await Promise.allSettled(
    available.map(source => boundedSource(source.search({ dna, limit: source.platform === "google_places" ? Math.max(perSourceLimit, 24) : perSourceLimit, ...contexts[source.platform] }), sourceTimeoutMs)),
  );

  const seen = new Set<string>();
  const buckets: SourceEvidence[][]=[];
  settled.forEach((result, index) => {
    const source = available[index];
    if (result.status === "rejected") {
      reports.set(source.platform, { platform: source.platform, status: "unavailable", reason: "Source temporarily unavailable", count: 0 });
      return;
    }

    const bucket:SourceEvidence[]=[];
    for (const item of result.value) {
      if (!usableEvidence(item)) continue;
      const key = `${item.platform}:${normalized(item.url) || normalized(item.title)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      bucket.push(item);
      const sourceLimit=source.platform === "google_places" ? Math.max(perSourceLimit, 24) : perSourceLimit;
      if (bucket.length >= sourceLimit) break;
    }
    buckets.push(bucket);
    const current = reports.get(source.platform);
    reports.set(source.platform, { ...(current ?? source.health(contexts[source.platform])), count: bucket.length });
  });

  // Round-robin prevents an early high-volume API from crowding every later source out of the evidence window.
  const evidence:SourceEvidence[]=[];
  for(let row=0;evidence.length<totalLimit;row+=1){
    let added=false;
    for(const bucket of buckets){const item=bucket[row];if(item){evidence.push(item);added=true;if(evidence.length>=totalLimit)break}}
    if(!added)break;
  }
  return { evidence, sources: [...reports.values()] };
}

