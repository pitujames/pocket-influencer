import type { SourceEvidence } from "@/domain/contracts";
import type { VenueSignal } from "@/radar/venue-signals";

export type FoodVenueKind = "single_snack" | "sweets" | "quick_bites" | "full_meal" | "unknown";

const clean = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** A Places listing does not establish menu or price. This is a conservative fit hint, not a menu claim. */
export function foodVenueKind(name: string, excerpt = ""): FoodVenueKind {
  const value = clean(`${name} ${excerpt.split(" · ")[0] ?? ""}`);
  if (/\b(?:vada pav|vadapav|wada pav|samosa|kachori|pani puri|panipuri|golgappa|misal pav)\b/.test(value)) return "single_snack";
  if (/\b(?:ladu|laddu|ladoo|mithai|sweets?|halwai|pedha|modak)\b/.test(value)) return "sweets";
  if (/\b(?:sandwich|burger|pizza|chaat|snack|bakery|juice|rolls?|frankie|shawarma)\b/.test(value)) return "quick_bites";
  if (/\b(?:restaurant|biryani|thali|dhaba|dining|kitchen|hotel|cafe|mughlai|punjab)\b/.test(value)) return "full_meal";
  return "unknown";
}

export function venueKind(signal: VenueSignal, byId: Map<string, SourceEvidence>): FoodVenueKind {
  return foodVenueKind(signal.name, byId.get(signal.placeSourceId)?.excerpt);
}

export function isSmallSnack(kind: FoodVenueKind) {
  return kind === "single_snack" || kind === "sweets";
}

export function comparableSnackKey(name: string) {
  const value = clean(name);
  if (/\b(?:vada pav|vadapav|wada pav)\b/.test(value)) return "vada pav";
  if (/\bmisal\b/.test(value)) return "misal";
  if (/\b(?:ladu|laddu|ladoo)\b/.test(value)) return "laddu";
  if (/\bsamosa\b/.test(value)) return "samosa";
  if (/\bpanipuri|pani puri|golgappa\b/.test(value)) return "pani puri";
  return "";
}

export function orderScope(kind: FoodVenueKind) {
  if (kind === "single_snack") return "Ek actual snack order; amount onsite agree karna";
  if (kind === "sweets") return "Jo mithai dono taste karne wale hain, utna hi actual order";
  if (kind === "quick_bites") return "Dono ke chosen items ka pehle agreed bill cap";
  return "Dono ke actual food order ka pehle agreed bill cap";
}
