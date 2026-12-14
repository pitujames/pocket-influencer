import type { ChannelDNA } from "./contracts";

export function isPeopleLedFoodShow(dna: ChannelDNA) {
  return /food|khana|taste/i.test(`${dna.niche} ${dna.contentFormat ?? ""}`)
    && /challenge|game|winner|loser|jeet|bill/i.test(`${dna.contentFormat ?? ""} ${dna.promise} ${dna.episodeFlow ?? ""}`);
}

export function isLocationLedShow(dna: ChannelDNA) {
  return isPeopleLedFoodShow(dna) || /travel|local food|street food|restaurant|city guide|walking tour|cafe/i.test(`${dna.niche} ${dna.contentFormat ?? ""}`);
}
