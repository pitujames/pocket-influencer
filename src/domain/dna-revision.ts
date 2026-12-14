/** New research carries the exact DNA revision; legacy runs use their generation date. */
export function matchesDNARevision(research: { dnaUpdatedAt?: string; generatedAt: string }, updatedAt: Date) {
  const current = updatedAt.getTime();
  if (!Number.isFinite(current)) return false;
  if (research.dnaUpdatedAt !== undefined) {
    return Date.parse(research.dnaUpdatedAt) === current;
  }
  return Date.parse(research.generatedAt) >= current;
}
