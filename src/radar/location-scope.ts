import type { SourceEvidence } from "@/domain/contracts";

type Located = { distanceKm?: number; locationScope?: SourceEvidence["locationScope"]; name?: string; location?: string; title?: string };
const norm = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Measured distance wins over an address containing the city's name. */
export function withinRadarRadius(venue: Located, base: string, radiusKm: number) {
  if (typeof venue.distanceKm === "number" && Number.isFinite(venue.distanceKm)) {
    return venue.distanceKm >= 0 && venue.distanceKm <= radiusKm;
  }
  return venue.locationScope === "start" || Boolean(norm(base) && norm(`${venue.name ?? ""} ${venue.location ?? ""} ${venue.title ?? ""}`).includes(norm(base)));
}
