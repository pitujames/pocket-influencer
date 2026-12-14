export const RADAR_SET_LIMIT = 12;
export const RADAR_BATCH_LIMIT = 2;
export const RADAR_MIN_BATCH = 1;

/** At most two new ideas per request. Never pad a batch with a weak idea. */
export function radarBatchCapacity(previousCount: number, more: boolean) {
  const remaining = more ? Math.max(0, RADAR_SET_LIMIT - previousCount) : RADAR_SET_LIMIT;
  const capacity = Math.min(RADAR_BATCH_LIMIT, remaining);
  return capacity >= RADAR_MIN_BATCH ? capacity : 0;
}

export function radarPage<T>(items: T[], visibleCount: number) {
  const visible = Math.max(RADAR_BATCH_LIMIT, visibleCount);
  return { items: items.slice(0, visible), nextCount: Math.min(RADAR_BATCH_LIMIT, Math.max(0, items.length-visible)) };
}
