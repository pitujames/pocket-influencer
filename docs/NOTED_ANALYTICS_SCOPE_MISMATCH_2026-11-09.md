# Noted issue: misleading connection-dashboard metrics

Status: **Corrective implementation completed following the creator’s later explicit request.** See CREATOR_WORKFLOW_FIXES_2026-11-09.md for release evidence and limits. The original diagnostic below is retained as history; native account totals are still not imported.

## User evidence

Four screenshots supplied in this chat show:

| Surface | What is displayed |
| --- | --- |
| YouTube Studio | Latest Short: “₹430 FREE KHANE KE LIYE BHAI NE YE KYA KAR DIYA…”; 1.3K views, 13 likes, one comment; first 21 hours 18 minutes; average percentage viewed 50.2%. |
| CreatorCrew YouTube card | “Latest video views” 174; “Saved published records” 10; captured 9 November, 11:07 am IST. No video identity displayed. |
| Instagram native insights | Account-level views 19,281; followers 12.2%, non-followers 87.8%; Instagram 19,281, Facebook 0. Selected reporting dates are not visible in this crop. |
| CreatorCrew Instagram card | “Latest video views” 466; “Saved published records” 22; captured 9 November, 11:07 am IST. No video identity displayed. |

The screenshots do not establish that 174 or 466 is a wrong stored provider value for its original video and capture time. They do establish a confusing comparison and an incorrect implication in the “Latest video views” label. Do not call these native account totals or claim reconciliation has passed.

## Confirmed source cause

`src/data/channel-intelligence.ts` orders snapshots by **capturedAt descending**, then chooses the first row for each platform. Thus `latestMetrics` means the most recently captured saved snapshot, which may belong to an older video. It is not selected by latest public publication date. `lastMetricProject` already contains the underlying saved project's identity.

`src/components/WorkspaceHub.tsx` presents that number as **Latest video views**, without showing the underlying video title/link. Its lower footnote mentions a saved video snapshot but does not repair the misleading per-card label or establish the same video/reporting window as the native screen.

The Instagram comparison also mixes **account-level views for an unseen date range** with a **single saved video's snapshot**. These scopes should not be expected to match. No native/API discrepancy for a matching video and time window has been demonstrated yet.

Saved published record counts are CreatorCrew records, bounded by the existing read query; they are not verified complete native video inventories and may include mirrored records. No claim of actual channel video totals is justified by those counts.

## Intended later correction, not implemented

1. Separate account overview metrics from individual-video performance.
2. Identify the account, metric definition, video/title/direct link, reporting period, source and capture time next to each number.
3. Choose an actual latest confirmed public upload when claiming “latest video”; otherwise clearly name the saved snapshot/video.
4. Show comparable native/API evidence for the same account, video, definition and period. Keep unavailable reports separate from zero and disclose freshness.
5. Distinguish native unique-video inventory from saved app records, including pagination/completeness and deduplication limits.
6. Verify metric semantics and reconciliation, not only that pages render or that an anonymous route responds successfully.

No code, deployment, provider sync, credentials, permissions, stored metrics, project records or automation settings were changed while recording this issue. Await the creator's instruction before implementing corrections.
