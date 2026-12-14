import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
const id = z.string().uuid();
export const scheduleGrantKey = (channelId: string) => `schedule-access:${channelId}`;
export const scheduleBeatKey = (channelId: string) => `schedule-heartbeat:${channelId}`;
export function scheduleKey(channelId: string, nonce: string, secret: string) {
  id.parse(channelId); id.parse(nonce);
  if (secret.length < 32) throw new Error("Scheduler key is not configured.");
  const body = `cc_schedules_v1.${channelId}.${nonce}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}
export function parseScheduleKey(header: string | null, secret: string | undefined) {
  if (!header || !secret || secret.length < 32 || header.length > 250) return null;
  const m = /^Bearer cc_schedules_v1\.([0-9a-f-]{36})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/i.exec(header);
  if (!m || !id.safeParse(m[1]).success || !id.safeParse(m[2]).success) return null;
  const expected = Buffer.from(`Bearer ${scheduleKey(m[1], m[2], secret)}`), actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? { channelId: m[1], nonce: m[2] } : null;
}
