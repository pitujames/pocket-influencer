import { after, NextResponse } from "next/server";
import { databaseConfigured } from "@/db/client";
import { authenticateScheduleAccess, schedulesEnabled } from "@/automation/schedule-access";
import { parseScheduleKey } from "@/domain/schedule-key";
import { runChannelSchedules } from "@/automation/scheduled-releases";
export const runtime = "nodejs";
export const maxDuration = 300;
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!parseScheduleKey(request.headers.get("authorization"), process.env.CREATOR_AUTOMATION_SECRET)) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  if (!databaseConfigured || !schedulesEnabled()) return NextResponse.json({ error: "Cloud posting is paused or unavailable" }, { status: 503, headers });
  const grant = await authenticateScheduleAccess(request.headers.get("authorization"));
  if (!grant) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  after(async () => { try { await runChannelSchedules(grant.channelId, grant.userId); } catch { console.error("Scheduled-post worker completion unavailable."); } });
  return NextResponse.json({ accepted: true, scope: "schedules_v1" }, { status: 202, headers });
}
