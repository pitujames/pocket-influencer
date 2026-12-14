import { notFound } from "next/navigation";
import { PostingSchedulerSetup } from "@/components/PostingSchedulerSetup";
import { ScheduledReleaseStatus } from "@/components/ScheduledReleaseStatus";
export default function SchedulerPreview() {
  if (process.env.NODE_ENV !== "development" || process.env.CREATOR_LOCAL_PREVIEW !== "1" || process.env.VERCEL) notFound();
  return <><p style={{ padding: 16 }}>LOCAL PREVIEW · fictional channel and receipts · no actual schedule</p><PostingSchedulerSetup channels={[{ id: "11111111-1111-4111-8111-111111111111", name: "Demo channel" }]} initial={{ ready: false, configured: false, lastCompletedAt: null, message: "Connect the free cloud posting scheduler once." }} /><div className="content" style={{ maxWidth: 850 }}><ScheduledReleaseStatus projectId="11111111-1111-4111-8111-111111111111" workerReady schedules={[{ id: "fictional", platform: "YouTube", status: "native_scheduled", publishAt: "2030-01-01T11:30:00Z", readyBy: "2030-01-01T11:15:00Z", readyAt: "2030-01-01T10:30:00Z", checkedAt: "2030-01-01T10:30:00Z", receiptKind: "native", error: null, readyDeadlineMissed: false }]} /></div></>;
}
