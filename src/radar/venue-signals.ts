import type { SourceEvidence } from "@/domain/contracts";

export type VenueStatus = "viral_now" | "rising_local" | "popular_spot" | "verified_place";
export type VenueSignal = {
  name: string;
  location: string;
  placeSourceId: string;
  sourceIds: string[];
  status: VenueStatus;
  reason: string;
  rating?: number;
  reviewCount?: number;
  distanceKm?: number;
  locationScope?: SourceEvidence["locationScope"];
};

const genericWords = new Set("and best famous popular top cafe restaurant hotel foods food corner kitchen house outlet the thane mumbai india branch family pure veg".split(" "));
const normalized = (value: string) => value.toLowerCase().replace(/&amp;/g, "and").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const numberFrom = (value: string) => Number(value.replaceAll(",", ""));

export function shortVenueName(value:string){
  // Preserve the brand, not a business listing's keyword-stuffed advert.
  return value.trim().replace(/\s*[-|]\s*(?:best|top|famous|north indian|mughlai|global dining and bar).*$/i,"").replace(/\s*\((?:thane|mumbai)\)\s*$/i,"").replace(/,\s*(?:thane|mumbai)(?:\s+(?:west|east))?$/i,"").trim();
}

export function venueEvidenceKey(item:SourceEvidence){
  // Evidence UUIDs change on every research pass; the real listing does not.
  return item.url.replace(/\/$/,"")||normalized(item.title);
}

function placeDetails(item: SourceEvidence) {
  const [rawName, ...address] = item.title.split(" · ");
  const rating = item.excerpt?.match(/(\d(?:\.\d)?)★/)?.[1];
  const reviews = item.excerpt?.match(/([\d,]+) reviews/i)?.[1];
  const parts=address.join(" · ").split(",").map(part=>part.trim()).filter(Boolean);
  const thaneIndex=parts.findIndex(part=>/^thane(?:\s+(?:west|east))?$/i.test(part));
  const skip=/\b(?:road|rd|highway|hwy|floor|shop|building|mall|hospital|station|office|opposite|beside|near|nr\.?|block|house|property|inds|industrial|estate)\b/i;
  const area=thaneIndex>0?[...parts.slice(0,thaneIndex)].reverse().find(part=>part.length<=42&&!skip.test(part)):undefined;
  const shortAddress=thaneIndex>=0?[area,parts[thaneIndex]].filter(Boolean).join(", "):parts.find(part=>part.length<=42&&!skip.test(part));
  return {
    name: shortVenueName(rawName),
    location: shortAddress ? `${shortVenueName(rawName)}, ${shortAddress}` : shortVenueName(rawName),
    rating: rating ? Number(rating) : undefined,
    reviewCount: reviews ? numberFrom(reviews) : undefined,
  };
}

function venueTokens(name: string) {
  return normalized(name).split(" ").filter(word => word.length >= 3 && !genericWords.has(word));
}

function mentionsVenue(source: SourceEvidence, name: string) {
  const text = normalized(`${source.title} ${source.excerpt ?? ""}`);
  const exact = normalized(name);
  if (exact.length >= 5 && text.includes(exact)) return true;
  const tokens = venueTokens(name);
  const required = Math.min(2, tokens.length);
  const textWords = new Set(text.split(" "));
  return required > 0 && textWords.has(tokens[0]) && tokens.filter(token => textWords.has(token)).length >= required;
}

function ageDays(source: SourceEvidence) {
  const time = Date.parse(source.capturedAt);
  return Number.isFinite(time) ? Math.max(0, (Date.now() - time) / 86_400_000) : 999;
}

function youtubeVelocity(source: SourceEvidence) {
  const daily = source.excerpt?.match(/([\d,]+) views\/day/i)?.[1];
  const views = source.excerpt?.match(/([\d,]+) views/i)?.[1];
  return { daily: daily ? numberFrom(daily) : 0, views: views ? numberFrom(views) : 0 };
}

function publicCorroborators(place: SourceEvidence, evidence: SourceEvidence[]) {
  const name = placeDetails(place).name;
  const linked=place.excerpt?.match(/Corroborates source: ([\w-]+)/)?.[1];
  return evidence.filter(item => item.id !== place.id && item.signalType !== "account_history" && item.platform !== "google_places" && item.platform !== "wikipedia" && ageDays(item) <= 180 && (item.id===linked||mentionsVenue(item, name)));
}

function formatReviews(value?: number) {
  return typeof value === "number" ? value.toLocaleString("en-IN") : null;
}

export function rankVenueSignals(evidence: SourceEvidence[]): VenueSignal[] {
  const places = evidence.filter(item => item.platform === "google_places" && item.status === "live");
  return places.map(place => {
    const details = placeDetails(place);
    const corroborators = publicCorroborators(place, evidence);
    // Old mentions/questions remain useful context, not recent momentum proof.
    const recentBuzz = corroborators.filter(item => item.signalType === "public_trend" && ageDays(item) <= 30);
    const platforms = new Set(recentBuzz.map(item => item.platform));
    const strongYouTube = recentBuzz.find(item => {
      if (item.platform !== "youtube") return false;
      const velocity = youtubeVelocity(item);
      return velocity.daily >= 1_000 || velocity.views >= 50_000;
    });
    const reviews = formatReviews(details.reviewCount);
    const placesProof = [details.rating ? `${details.rating.toFixed(1)}★` : null, reviews ? `${reviews} reviews` : null].filter(Boolean).join(" · ");
    let status: VenueStatus;
    let reason: string;
    if (platforms.size >= 2 && strongYouTube) {
      const velocity = strongYouTube ? youtubeVelocity(strongYouTube) : null;
      const socialProof = velocity?.daily ? `${velocity.daily.toLocaleString("en-IN")} average views/day` : `${platforms.size} recent public sources`;
      status = "viral_now";
      reason = `${socialProof}${placesProof ? ` + Google Places ${placesProof}` : ""}; exact venue ka recent cross-source buzz verified hai.`;
    } else if (recentBuzz.length) {
      const label = strongYouTube ? "Recent high-view YouTube mention" : recentBuzz[0].platform === "youtube" ? "Recent YouTube mention" : "Recent public mention";
      status = "rising_local";
      reason = `${label}${placesProof ? ` + Google Places ${placesProof}` : ""}; local buzz mil raha hai, platform-wide spike abhi prove nahi hua.`;
    } else if ((details.rating ?? 0) >= 4.1 && (details.reviewCount ?? 0) >= 200) {
      status = "popular_spot";
      reason = `Google Places ${placesProof}; established local reviews hain, recent growth proof abhi nahi.`;
    } else {
      status = "verified_place";
      reason = `Google Places listing verified${placesProof ? ` · ${placesProof}` : ""}; shoot se pehle timing aur availability confirm karo.`;
    }
    return {
      ...details,
      placeSourceId: place.id,
      sourceIds: [place.id, ...corroborators.map(item => item.id)],
      status,
      reason,
      distanceKm:place.distanceKm,
      locationScope:place.locationScope,
    };
  }).toSorted((a, b) => {
    const priority: Record<VenueStatus, number> = { viral_now: 4, rising_local: 3, popular_spot: 2, verified_place: 1 };
    const scopePriority=(value?:SourceEvidence["locationScope"])=>value==="start"?3:value==="nearby"?2:value==="expanded"?1:0;
    return scopePriority(b.locationScope)-scopePriority(a.locationScope)||priority[b.status] - priority[a.status] || (a.distanceKm??999)-(b.distanceKm??999) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0);
  });
}

