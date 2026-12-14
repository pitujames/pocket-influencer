"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { and, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { isAIProvider } from "@/ai/providers";
import { db, databaseConfigured } from "@/db/client";
import { aiConnections, channels, evidence, radarRuns } from "@/db/schema";
import { researchContexts } from "@/integrations/research-contexts";
import { decryptSecret } from "@/lib/crypto";
import { currentUser } from "@/lib/current-user";
import { collectRadarEvidence } from "@/radar/research";
import { isCredentialAIError, isTemporaryAIError, isUnavailableQuotaError, runRadarTeam } from "@/radar/team";
import { researchSources } from "@/research/registry";
import { opportunityScore, radarArtifactSchema } from "@/domain/radar";
import { gameFamily, isGuessingGame, inspectRadarCandidate } from "@/radar/quality";
import { isLocationLedShow } from "@/domain/content-format";
import { isPeopleLedFoodShow } from "@/radar/producer";
import { rankVenueSignals, venueEvidenceKey } from "@/radar/venue-signals";
import { isSmallSnack, venueKind } from "@/radar/venue-fit";
import { resolveVenueBuzzPlaces } from "@/research/public";
import { summarizePlayableGame } from "@/radar/game-summary";
import { radarBatchCapacity } from "@/radar/capacity";
import { withinRadarRadius } from "@/radar/location-scope";
import {loadChosenAILessons} from "@/data/ai-workbench";
import { loadCrewMemory, loadPublishedEpisodes,memoryPrompt } from "@/crew/memory";
import {episodeContinuityPrompt} from "@/domain/episode-continuity";
import { matchesDNARevision } from "@/domain/dna-revision";
import {needsIdeaReview} from "@/domain/idea-quality";
import {EpisodeGenerationError,episodeFailureMessage} from "@/domain/episode-generation-error";
import {withGenerationLease} from "@/data/generation-lease";

export type RadarResult = { ok: true; count: number; total: number } | { ok: false; error: string };
export type RadarRequest = { mode?: "refresh" | "more"; runId?: string };

const normalized = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function refreshRadarAction(input: unknown = {}): Promise<RadarResult> {
  const parsed=z.object({mode:z.enum(["refresh","more"]).optional(),runId:z.string().uuid().optional()}).safeParse(input);
  if(!parsed.success)return{ok:false,error:"Choose a valid Radar request."};
  const request=parsed.data;
  const signal=AbortSignal.timeout(205_000);
  if (!databaseConfigured) return { ok: false, error: "Database is unavailable." };
  const user = await currentUser();
  if (!user) return { ok: false, error: "Sign in with Google first." };

  const [channel] = await db.select().from(channels).where(eq(channels.userId, user.id)).limit(1);
  if (!channel) return { ok: false, error: "Save Channel DNA first." };

  const mode = request.mode === "more" ? "more" : "refresh";
  const [latestRow] = await db.select().from(radarRuns).where(eq(radarRuns.channelId, channel.id)).orderBy(desc(radarRuns.createdAt)).limit(1);
  const latest = latestRow ? radarArtifactSchema.safeParse(latestRow.payload) : null;
  const previous = latest?.success ? latest.data.candidates : [];
  if (mode === "more" && (!latestRow || !latest?.success || latestRow.id !== request.runId)) {
    return { ok: false, error: "This Radar changed in another tab. Refresh the page before loading more." };
  }
  if (mode === "more" && latest?.success && !matchesDNARevision(latest.data, channel.updatedAt)) {
    return { ok: false, error: "Your Channel DNA changed. Use Update to research with your latest creative rules before finding more ideas." };
  }
  if(mode==="more"&&previous.some(card=>needsIdeaReview(card,isPeopleLedFoodShow(channel.dna))))return{ok:false,error:"These saved ideas predate the new shoot-worthy review. Use Update for a fresh set; your selected projects stay unchanged."};
  const batchCapacity = radarBatchCapacity(previous.length, mode === "more");
  if (!batchCapacity) {
    return { ok: false, error: `You have ${previous.length} distinct ideas. Select the strongest ones or Update for a fresh set.` };
  }

  const [brain] = await db.select().from(aiConnections).where(and(eq(aiConnections.userId,user.id),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))return{ok:false,error:"Connect one AI Brain so your creative team can build DNA-fit ideas."};

  const selectedBrain={...brain,provider:brain.provider};
  return withGenerationLease<RadarResult>({userId:user.id,scope:`channel:${channel.id}`,task:"radar"},async()=>{
  const brain=selectedBrain;
  try {
  const priorIds=mode==="more"?[...new Set(previous.flatMap(card=>card.sourceIds))]:[];
  const priorEvidence=priorIds.length?await db.select().from(evidence).where(and(eq(evidence.channelId,channel.id),inArray(evidence.id,priorIds))):[];
  const priorPlaces=priorEvidence.map(row=>row.payload).filter(item=>item.platform==="google_places");
  const previousVenueKeys=priorPlaces.map(venueEvidenceKey);
  const excludedVenueNames=priorPlaces.map(item=>item.title.split(" · ")[0]);

  const contexts = await researchContexts(user.id, channel.id);
  const research = await collectRadarEvidence({ dna: channel.dna, contexts, sources: researchSources });
  const resolvedVenues=await resolveVenueBuzzPlaces(channel.dna,research.evidence);
  let addedVenues=0;
  for(const resolved of resolvedVenues){
    const venueName=normalized(resolved.title.split(" · ")[0]);
    const existing=research.evidence.find(item=>item.platform==="google_places"&&normalized(item.title.split(" · ")[0])===venueName);
    const link=resolved.excerpt?.match(/Corroborates source: ([\w-]+)/)?.[0];
    if(existing&&link){
      if(!existing.excerpt?.includes(link))existing.excerpt=[existing.excerpt,link].filter(Boolean).join(" · ");
    }else if(!existing){
      research.evidence.push(resolved);addedVenues+=1;
    }
  }
  if(addedVenues){
    const placesReport=research.sources.find(item=>item.platform==="google_places");
    if(placesReport)placesReport.count+=addedVenues;
  }

  if (research.evidence.length) {
    await db.insert(evidence).values(research.evidence.map(item => ({
      id: item.id,
      channelId: channel.id,
      payload: item,
      expiresAt: new Date(Date.now() + 7 * 24 * 3_600_000),
    }))).onConflictDoNothing();
  }

    let result: Awaited<ReturnType<typeof runRadarTeam>>;
    const [memory,episodes]=await Promise.all([loadCrewMemory(user.id,channel.id),loadPublishedEpisodes(user.id,channel.id)]);
    const learningContext=memoryPrompt(memory)+"\n"+episodeContinuityPrompt(episodes)+"\n"+await loadChosenAILessons(user.id,channel.id);
    {
      result = await runRadarTeam({
        signal,
        provider: brain.provider,
        apiKey: decryptSecret(brain.encryptedKey),
        selectedModel: brain.model,
        dna: channel.dna,
        evidence: research.evidence,
        excludedIdeas: mode==="more"?previous.map(candidate => candidate.idea):[],
        excludedGames: mode==="more"?previous.map(candidate=>candidate.game??""):[],
        excludedVenues:excludedVenueNames,
        excludedVenueKeys:previousVenueKeys,
        excludedBriefs:previous.flatMap(card=>card.shootBrief?[card.shootBrief]:[]),
        learningContext,
      });
    }
    signal.throwIfAborted();

    const evidenceById = new Map(research.evidence.map(item => [item.id,item]));
    const venueBySourceId = new Map(rankVenueSignals(research.evidence).map(signal => [signal.placeSourceId, signal]));
    const allowedSourceIds = new Set(evidenceById.keys());
    const sourceTitles = new Set(research.evidence.map(item => normalized(item.title)));
    const previousKeys = new Set(mode === "more" ? previous.map(candidate => normalized(candidate.idea)) : []);
    const usedGameFamilies = new Set(mode === "more" ? previous.map(candidate => gameFamily(candidate.game??"")) : []);
    const usedVenues = new Set(previousVenueKeys);
    let guessingCount=0;
    let smallSnackCount = 0;
    const startLocation=normalized(channel.dna.baseLocation??channel.dna.regions[0]??"");
    const allowedRadiusKm=mode==="refresh"?5:12;
    const seenIdeas = new Set<string>();
    const sanitizeCandidate = (candidate:(typeof result.candidates)[number]) => {
      const ideaKey = normalized(candidate.idea);
      const sourceIds = [...new Set(candidate.sourceIds.filter(id => allowedSourceIds.has(id)))];
      if (!ideaKey || previousKeys.has(ideaKey) || seenIdeas.has(ideaKey) || sourceTitles.has(ideaKey)) return [];
      const requestedVenue=candidate.venueSourceId&&sourceIds.includes(candidate.venueSourceId)?venueBySourceId.get(candidate.venueSourceId):undefined;
      const family=gameFamily(candidate.game);
      if(usedGameFamilies.has(family))return[];
      const candidatePlaces=sourceIds.flatMap(id=>{const source=evidenceById.get(id);return source?.platform==="google_places"?[source]:[]});
      if(candidatePlaces.some(source=>usedVenues.has(venueEvidenceKey(source))))return[];
      if(isPeopleLedFoodShow(channel.dna)&&isGuessingGame(candidate.game)&&guessingCount>=1)return[];
      if(requestedVenue&&isSmallSnack(venueKind(requestedVenue,evidenceById))&&smallSnackCount>=1)return[];
      const startsLocal=startLocation&&normalized(`${candidate.idea} ${candidate.location}`).includes(startLocation);
      const localFit=requestedVenue?withinRadarRadius(requestedVenue,startLocation,allowedRadiusKm):startsLocal;
      if(isLocationLedShow(channel.dna)&&startLocation&&!localFit)return[];
      const cited=sourceIds.flatMap(id=>{const item=evidenceById.get(id);return item?[item]:[]});
      const marketEvidence=cited.filter(item=>item.signalType!=="account_history");
      if (candidate.origin === "trend_backed" && !marketEvidence.length) return [];
      let verifiedSourceIds=candidate.origin === "trend_backed" ? sourceIds : [];
      const verifiedVenueSourceId=candidate.venueSourceId&&verifiedSourceIds.includes(candidate.venueSourceId)?candidate.venueSourceId:undefined;
      const venueSignal=verifiedVenueSourceId?venueBySourceId.get(verifiedVenueSourceId):undefined;
      if(venueSignal){
        // Venue verification may add a corroborating source, but it must not
        // replace the demand, competitor-gap or channel-history evidence that
        // made this particular idea useful in the first place.
        verifiedSourceIds=[...new Set([...venueSignal.sourceIds.filter(id=>allowedSourceIds.has(id)),...verifiedSourceIds])];
      }
      const verifiedCandidate={...candidate,gameSummary:candidate.gameSummary??summarizePlayableGame(candidate.game),sourceIds:verifiedSourceIds,venueSourceId:verifiedVenueSourceId,venueStatus:venueSignal?.status,venueReason:venueSignal?.reason};
      if(inspectRadarCandidate(verifiedCandidate,channel.dna,evidenceById).length)return[];
      seenIdeas.add(ideaKey);
      usedGameFamilies.add(family);
      if(isGuessingGame(candidate.game))guessingCount+=1;
      if(requestedVenue){for(const source of candidatePlaces)usedVenues.add(venueEvidenceKey(source));if(isSmallSnack(venueKind(requestedVenue,evidenceById)))smallSnackCount+=1;}
      const verifiedEvidence=verifiedSourceIds.flatMap(id=>{const item=evidenceById.get(id);return item?[item]:[]});
      const verifiedMarketEvidence=verifiedEvidence.filter(item=>item.signalType!=="account_history");
      const diversity=new Set(verifiedEvidence.map(item=>item.platform)).size;
      const confidence:"low"|"medium"|"high"=candidate.origin!=="trend_backed"||diversity<2?"low":verifiedMarketEvidence.length>=2?candidate.confidence==="high"&&venueSignal?.status==="viral_now"?"high":"medium":"low";
      const onlyListings=verifiedMarketEvidence.every(item=>item.platform==="google_places");
      const scoreBreakdown=onlyListings?{...candidate.scoreBreakdown,demand:Math.min(65,candidate.scoreBreakdown.demand),momentum:Math.min(35,candidate.scoreBreakdown.momentum)}:candidate.scoreBreakdown;
      return [{ ...verifiedCandidate, id: randomUUID(), platforms: [...new Set(candidate.platforms)], confidence, scoreBreakdown, score:opportunityScore(scoreBreakdown,verifiedSourceIds.length,candidate.origin,diversity) }];
    };
    let candidates = result.candidates.flatMap(sanitizeCandidate).slice(0,batchCapacity);


    if (candidates.length < 1) {
      return { ok: false, error: "Radar could not verify a fresh, shootable batch in this pass. Your current ideas are safe—try again." };
    }

    const payload = {
      query: [channel.dna.niche, ...channel.dna.pillars.slice(0, 2)].filter(Boolean).join(" · "),
      generatedAt: new Date().toISOString(),
      dnaUpdatedAt: channel.updatedAt.toISOString(),
      research:{evidenceIds:research.evidence.map(item=>item.id),sources:research.sources},
      candidates: mode === "more" ? [...previous, ...candidates] : candidates,
    };

    const saved = await db.transaction(async tx => {
      // Serialize with DNA saves so an in-flight result cannot claim newer rules.
      const [current] = await tx.select({updatedAt:channels.updatedAt}).from(channels)
        .where(and(eq(channels.id,channel.id),eq(channels.userId,user.id))).for("update");
      if (!current || !matchesDNARevision(payload,current.updatedAt)) return false;
      if(mode==="more"&&latestRow){
        const [row]=await tx.update(radarRuns).set({payload}).where(and(eq(radarRuns.id,latestRow.id),eq(radarRuns.channelId,channel.id),eq(radarRuns.payload,latestRow.payload))).returning({id:radarRuns.id});
        return Boolean(row);
      }
      await tx.insert(radarRuns).values({channelId:channel.id,payload});
      return true;
    });
    if(!saved)return{ok:false,error:"Your DNA or Radar changed during research. Update again with the latest rules; nothing was overwritten."};
    // "more" updates the existing run instead of inserting a new row. Explicit
    // invalidation ensures router.refresh() receives the expanded payload
    // instead of a previously rendered six-card workspace.
    revalidatePath("/ideas");
    return { ok: true, count: candidates.length, total: payload.candidates.length };
  } catch (error) {
    console.error("Radar AI error",{name:error instanceof Error?error.name:"unknown",...(error instanceof EpisodeGenerationError?{kind:error.kind,stage:error.stage}:{})});
    if (isCredentialAIError(error)) return { ok: false, error: "Your AI provider rejected this API key. Update it in AI Brain, then retry." };
    if (isUnavailableQuotaError(error)) return { ok: false, error: "Your connected API project has no quota for this model. Check that project's billing and model access in your provider console, or choose a model with available quota. Retrying won't fix a zero limit; your current ideas are safe." };
    if (isTemporaryAIError(error)) return { ok: false, error: "Your AI provider is temporarily busy or took too long. Your current ideas and connection are safe. Retry shortly—no reconnect needed." };
    const episodeMessage=episodeFailureMessage(error);if(episodeMessage)return{ok:false,error:episodeMessage};
    return { ok: false, error: "No fresh episode passed the creator review this time. Your previous ideas are safe—try Update again, or give your crew a specific situation in I have an idea." };
  }
  });
}
