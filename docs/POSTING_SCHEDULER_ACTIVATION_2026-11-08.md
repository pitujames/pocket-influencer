# Posting scheduler — one-time activation

**Superseding status, 9 November 2026:** activation is complete. The creator performed the approved private paste; job **8823636** is saved/enabled every minute with response saving OFF. CreatorCrew confirmed completed TASTE & DARE posting-worker work at **2026-11-09T05:30:58.645Z** and **2026-11-09T05:32:22.349Z**. The comments job remains separate. No new release was queued or sent. A real specifically authorized timed video release is still required for provider-delivery acceptance. Historical blocked checkpoints below are retained as history; see HELD_GATES_PROGRESS_2026-11-09.md for the actual activation evidence.

The website code and a background connection are separate. Do not mark the feature operational from a deployment, a key copy, a 202 HTTP response or a comment-worker badge alone.

## Creator's review

Open https://creatorcrew-studio.vercel.app/settings/scheduler and choose TASTE & DARE. Review the checkbox granting the new channel-only posting worker permission to prepare/deliver explicitly approved NEW schedules. This is not the comments key and does not give cron-job.org a Google/social password, social token, AI access, other-channel access or permission to drain old queues. The specific posting-key transfer to cron-job.org needs the creator's approval.

After approval, use **Prepare posting scheduler header**, then **Copy private header**. Never paste the private value into chat, a report, a URL/query string, logs, shared files or a screenshot.

## Existing free cron-job.org account

Create a SEPARATE job called `CreatorCrew scheduled posts — TASTE & DARE`:

- Method: GET.
- URL: `https://creatorcrew-studio.vercel.app/api/automation/schedules/tick`.
- Interval: every minute, all hours/days; the database stores absolute UTC release times.
- Header name: `Authorization`.
- Header value: paste the private posting header directly in the service's private field.
- Response/body saving: off.
- Do not edit, disable or replace the existing comments job.

No paid account, API credit, billing activation or new social-account permission is needed for this connection. If any paid-plan prompt appears, stop rather than accepting it.

## Required completion check

1. Run the new job once while no new release is scheduled. It should return 202 with accepted=true and scope=schedules_v1. That is only dispatch acknowledgment.
2. On CreatorCrew use **Check cloud posting worker**. Require a completed matching-channel heartbeat within three minutes and the message **Cloud posting worker verified**.
3. A future real release must have its video fully uploaded, factual platform copy saved and all intended destinations explicitly approved before scheduling. Select each destination's time at least 30 minutes ahead.
4. Confirm the per-project timeline separately: saved → preparing → provider upload/container → processing ready by T-15 → exact native schedule verified or cloud due-time publication → provider-confirmed public receipt.
5. Actual account/provider delivery remains a live acceptance gate. Do not create a public test post without a specifically authorized real release. The already manually posted 7 November reel must never be reused as a scheduler test or sent again.

YouTube may still require legitimate reconnect with upload/read scope. A website/Studio login or the deployed token-preservation repair does not restore previously lost scope. The creator must personally handle any Google security warning; do not bypass it.

## Boundaries and recovery

- After cloud upload the PC/browser can be offline. Cloud services and providers still need connectivity.
- YouTube/Facebook native accepted schedules run at the provider. Closing CreatorCrew does not cancel them.
- Threads/Instagram dispatch requires the cloud worker. It operates on a minute cadence; exact-second release and uninterrupted provider availability are not guaranteed.
- Pending/ready container schedules can be cancelled in CreatorCrew. Once a native schedule is accepted, cancel/change it in the provider UI and reconcile the original object; never upload another copy blindly.
- Unknown remote outcome means needs_review. A release missed by more than two minutes is not automatically posted late.
- Rollback: disconnect the new posting grant or set CREATOR_SCHEDULES_ENABLED=false to stop new cloud dispatch. This does not cancel schedules already held by providers.
- Pre-release production rollback target: `dpl_syW3wx6GrJpxYPmVdFCbPVaCVSLs` / https://creatorcrew-studio-9sneldhf0-pitujames.vercel.app . Rolling back code does not cancel provider-held schedules either.

## Current activation checkpoint - 8 November 2026

The creator specifically approved the separate posting grant and its private-key transfer to the existing free cron-job.org account. Browser access recovered. The TASTE & DARE posting header was prepared through the authenticated production UI. Its value was kept private. The cron-job.org NEW job form is prepared with the exact title, URL, GET method, every-minute interval, response saving OFF and Authorization key name. The Authorization Value remains EMPTY and the new job has NOT been created or enabled. The existing comments-only job 8793405 was left unchanged.

Concrete blocker: the UI copy button reports success, but supported browser-control paste receives an empty virtual clipboard. An opaque source-to-destination clipboard relay also returned no items. Do not read the redacted field, auth caches or secrets to bypass this. A manual Copy private header -> Authorization Value paste was requested; both source and destination tabs were preserved. After the creator says done, first navigate away from the private header section before taking observations or screenshots, create the job, run one empty-queue wake-up, and verify the completed channel heartbeat. Never print or capture the header value.

The actual authenticated status check returned: Posting worker has not completed a recent run. Scheduling is unavailable. No completed live heartbeat, actual provider schedule or public delivery is verified. No release was queued. The already manually posted reel must not be reused. Do not claim background scheduling operational until the completed heartbeat is observed.


## Follow-up after creator requested autonomous completion

The creator asked the operator to finish without further questions while they sleep. This did not supply the missing pasted key. One bounded supported alternative was checked: the cron Authorization field's browser context menu produced no paste option. The service's supported Import from cURL dialog accepts pasted command text only, not a file, so it does not remove the same clipboard dependency; the empty dialog was cancelled without importing. No protected field was exposed, no clipboard/credential cache was read through other tools, no native security/UI workaround was used, and no empty-key job was saved. The posting job remains an unsaved prepared form; Authorization Value is empty. The last authenticated worker check remains unavailable/no recent completed run. Both setup tabs are preserved. No new approval is needed; actual private paste is the unresolved operator-access step. No release was queued or sent.
