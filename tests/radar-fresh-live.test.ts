import { it, expect, vi } from "vitest";
import {mkdir,writeFile} from "node:fs/promises";
vi.mock("server-only", () => ({}));

it.skipIf(process.env.RADAR_LIVE !== "1")("reviews fresh episodes with saved DNA; never saves or publishes ideas", async () => {
  process.loadEnvFile(".env.local");
  const { db } = await import("@/db/client");
  const { channels, aiConnections, radarRuns, evidence } = await import("@/db/schema");
  const { and, eq, ilike, desc, inArray } = await import("drizzle-orm");
  const { radarArtifactSchema } = await import("@/domain/radar");
  const { decryptSecret } = await import("@/lib/crypto");
  const { isAIProvider } = await import("@/ai/providers");
  const { produceFreshEpisodes } = await import("@/radar/episode-producer");
  const { resolveProviderModel } = await import("@/ai/providers");
  const {loadPublishedEpisodes}=await import("@/crew/memory");
  const {episodeContinuityPrompt}=await import("@/domain/episode-continuity");
  const [channel] = await db.select().from(channels).where(ilike(channels.name, "%TASTE%DARE%")).limit(1);
  expect(channel).toBeDefined();
  if(process.env.RADAR_DNA_ONLY==="1"){
    console.log(JSON.stringify({savedDNA:channel.dna},null,2));
    return;
  }
  const [brain] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId, channel.userId), eq(aiConnections.primary, true), eq(aiConnections.status, "connected"))).limit(1);
  if (!brain || !isAIProvider(brain.provider)) throw new Error("No connected brain");
  console.log(JSON.stringify({model:process.env.RADAR_MODEL??brain.model}));
  if(process.env.RADAR_MODELS==="1"){
    const {providerModelCandidates}=await import("@/radar/team");
    console.log(await providerModelCandidates(brain.provider,decryptSecret(brain.encryptedKey),brain.model));
    return;
  }
  const [run] = await db.select().from(radarRuns).where(eq(radarRuns.channelId, channel.id)).orderBy(desc(radarRuns.createdAt)).limit(1);
  const artifact = radarArtifactSchema.parse(run.payload);
  const ids = [...new Set([...(artifact.research?.evidenceIds ?? []), ...artifact.candidates.flatMap(card => card.sourceIds)])];
  const rows = await db.select().from(evidence).where(and(eq(evidence.channelId, channel.id), inArray(evidence.id, ids)));
  let research=rows.map(row=>row.payload);
  if(process.env.RADAR_REFRESH_YOUTUBE==="1"){
    // Explicit opt-in: normal OAuth renewal may update the saved access token.
    // Research stays in memory; no ideas, billing or model settings are changed.
    const {googleConnection}=await import("@/integrations/google");
    const {youtubeSource}=await import("@/research/youtube");
    const google=await googleConnection(channel.userId);
    if(!process.env.YOUTUBE_API_KEY&&(!google?.hasYouTube||!google.accessToken))throw new Error("YouTube research needs reconnection");
    const fresh=await youtubeSource.search({dna:channel.dna,limit:12,accessToken:google?.accessToken});
    expect(fresh.length).toBeGreaterThan(0);
    console.log(JSON.stringify({freshResearch:fresh.map(item=>({title:item.title,url:item.url,excerpt:item.excerpt}))},null,2));
    research=[...fresh,...research.filter(item=>item.platform!=="youtube")];
  }
  const result = await produceFreshEpisodes({ provider: brain.provider, apiKey: decryptSecret(brain.encryptedKey), model: resolveProviderModel(brain.provider,process.env.RADAR_MODEL??brain.model), dna: channel.dna, evidence: research,
    excludedIdeas:[], excludedGames:[], excludedVenueKeys:[], learningContext:episodeContinuityPrompt(await loadPublishedEpisodes(channel.userId,channel.id)),
    onDraft:draft=>console.log(JSON.stringify({status:"Unapproved draft, awaiting review",draft},null,2)),
    onReview:(draft,issues)=>console.log(JSON.stringify({draft,issues},null,2)),
    ...(process.env.RADAR_SEED ? {seedIdea:process.env.RADAR_SEED} : {}),
  });
  expect(result.candidates.length).toBeGreaterThan(0);
  if(process.env.RADAR_SEED?.includes("Punjab"))expect(result.candidates.every(item=>!/Thane/i.test(item.location))).toBe(true);
  await mkdir("docs/qa",{recursive:true});await writeFile("docs/qa/unedited-radar-situation-2026-10-21.json",JSON.stringify({seed:process.env.RADAR_SEED??null,candidates:result.candidates},null,2));
  console.log(JSON.stringify({ review: "Fresh AI episodes; no idea, billing or saved-model changes", candidates: result.candidates }, null, 2));
}, 240_000);
