import { it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions/cloud-schedule", () => ({ preparePostingSchedulerAction: vi.fn(), checkPostingSchedulerAction: vi.fn(), disconnectPostingSchedulerAction: vi.fn(), cancelCloudScheduleAction: vi.fn() }));
import { PostingSchedulerSetup } from "@/components/PostingSchedulerSetup";
import { ScheduledReleaseStatus } from "@/components/ScheduledReleaseStatus";
it("requires explicit posting-key review, keeps private credentials out of initial markup and explains offline boundaries", () => {
  const html = renderToStaticMarkup(createElement(PostingSchedulerSetup, { channels: [{ id: "synthetic", name: "Demo" }], initial: { ready: false, configured: false, lastCompletedAt: null, message: "No verified posting worker." } }));
  expect(html).toContain("No verified posting worker"); expect(html).toContain("15 minutes"); expect(html).toContain("every minute"); expect(html).toContain("cloud service and social platform still need connectivity"); expect(html).not.toContain("cc_schedules_v1."); expect(html).not.toContain('type="password"'); expect(html).toContain("cannot run old queues");
});
it("does not turn a saved queue into a confirmed ready or public delivery", () => {
  const html = renderToStaticMarkup(createElement(ScheduledReleaseStatus, { projectId: "synthetic", workerReady: false, schedules: [{ id: "synthetic", platform: "youtube", status: "pending", publishAt: "2030-01-01T11:30:00Z", readyBy: "2030-01-01T11:15:00Z", readyAt: null, checkedAt: null, receiptKind: null, error: null, readyDeadlineMissed: false }] }));
  expect(html).toContain("Processing readiness not yet confirmed"); expect(html).toContain("worker is not currently verified"); expect(html).not.toContain("Published · provider confirmed");
});
