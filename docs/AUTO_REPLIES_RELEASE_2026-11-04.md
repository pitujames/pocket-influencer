> SUPERSEDED STATUS - 5 November 2026: the user completed the private-header paste, job 8793405 is now active, all 11 currently linked published project records have saved no-model public reply policies, and one genuine new Instagram automatic reply is provider-confirmed. See AUTO_REPLIES_ACTIVATION_2026-11-05.md for the latest evidence, scope, polling latency and remaining write-test limits. The inactive states below are historical.
# Comment automation release and activation handoff - 4 November 2026

## Current operational result

Automatic replies are NOT running. The live Foodie Mood Engage page for project b9c570bf-19b8-4860-a572-58d87e985fdb visibly reports "Not running - background delivery unavailable", with 0 provider-confirmed public replies. The first-50 commenter campaign also reports Not running, 0 provider-confirmed DMs, 0/50 reserved slots and 0 items needing review. Both enable controls remain disabled because no completed channel scheduler heartbeat has been verified.

The user approved the free cron-job.org connection and sharing its channel-specific background credential, completed signup/Terms themselves, and authorized this video's ordinary replies. No additional approval is being requested. This handoff records a browser transfer blocker, not missing user consent.

## Deployed implementation

Production alias: https://creatorcrew-studio.vercel.app
Immutable release: https://creatorcrew-studio-hqib046qn-pitujames.vercel.app
Deployment: dpl_9NELGv4TttXyXkJoK9cas9VTZYvh (Ready; alias independently inspected).

The release adds an owner-only setup page and a revocable channel-specific scheduler key. The new /api/automation/comments/tick endpoint accepts only this scoped credential; the protected Vercel root secret remains server-side. Scoped work cannot publish posts, Stories, legacy messages, other channels or paid model calls. Existing projects and account permissions are unchanged.

Per-video public replies require an actual completed channel heartbeat and explicit video rules. Existing seven-day comments require a separate opt-in. Provider reply preflight avoids duplicating replies made outside CreatorCrew. Durable claims preserve uncertain delivery for review.

The first-50 feature is one approved private thank-you per eligible positive Instagram commenter, limited to 50 unique people per project and 20 per day, within the documented comment-private-reply eligibility window. Likes-only unsolicited DMs are not supported. Questions, complaints, ambiguous text and uncertain sends are held. A denied/rate-limited provider response pauses the campaign. Returned message identifiers are preserved even when the receipt is unexpected. None of this constitutes live provider-send acceptance yet.

Production configuration is comments_only with the scoped worker unpaused and comment-thanks code enabled. Story publishing, requested-link DMs and editor sharing remain disabled. These environment flags do not mean that any per-video campaign is active.

## Checks actually completed

- Full offline suite: 1,114 passed, 6 live tests skipped, 0 failed.
- Final focused scheduler/reply checks: 50 passed across 5 files.
- Typecheck, production build and both runtime trace checks passed.
- Candidate and final live anonymous smoke checks: 56/56 each.
- Final live smoke captured 2026-11-04T17:21:08.716Z.
- Final alias inspection resolves to the exact deployment above.
- Earlier free comment sync confirmed reads from all four publishing platforms and saved six genuine comments. No AI drafting was invoked.

Evidence is in .qa-temp/auto-replies-2026-11-04/: final-complete-tests.json, repair-final-tests.log, repair-final-build.log, repair-candidate-smoke.json, final-live-smoke.json, final-live-alias.log, runtime-config.json, upload-audit.json and repair-promote.log.

## Free scheduler saved, deliberately inactive

cron-job.org job ID: 8793405
Title: CreatorCrew - comments-only checks
Console: https://console.cron-job.org/jobs
GET https://creatorcrew-studio.vercel.app/api/automation/comments/tick
Schedule: */2 * * * * (every two minutes).
Save response bodies: OFF.
Job enabled: OFF. Last execution: none; Next execution: Inactive.
The saved job has no Authorization value; cron-job.org omitted the empty header row when saving. No test run or scheduled run was made. On the subsequent activation handoff, the existing job was reopened and an unsaved Authorization row was left ready for the user to paste its value.

The live CreatorCrew page successfully prepared the restricted header and displayed a masked field. Its Copy button reported success, but the supported browser clipboard exposed no data and the supported paste control reported an empty virtual clipboard. The password-field read was redacted; no attempt was made to unmask it or work around that protection. No key was printed, logged or placed in this report, and no Vercel protected secret was exported. The job was saved disabled instead of creating repeated unauthorized calls.

## Exact remaining activation

In a normal signed-in browser, open CreatorCrew /settings/automation, choose TASTE & DARE, prepare then Copy private header. Open the saved cron job's Edit > Advanced section and paste that value into Authorization. Save with Enable job ON and response saving OFF. This uses the already-approved credential destination; do not use a root automation secret or put credentials in a URL.

Verify an actual scheduled execution and a completed channel heartbeat using Check background status. HTTP 200 accepted alone does not prove worker completion. Then enable the selected public rules only on the Foodie Mood video, including eligible existing comments and deterministic positive thanks if desired under the user's existing instruction. Enable the exact first-50 commenter message separately. Verify a genuine provider-confirmed reply/DM receipt; skip existing or uncertain sends. Do not add public test comments or enable other videos.

Until those checks succeed, do not describe automatic replies or DMs as operational. No purchases, paid API/model requests, public posts, Stories, replies, DMs, security changes or extra account permissions were performed during this setup. No whole-site production-ready sign-off is claimed.

## Rollback

Preferred pre-automation release: dpl_FgPaJ4C6eqm6NKJersM4JTW6wsBj, https://creatorcrew-studio-e3457b7c8-pitujames.vercel.app. Pause the cron job before rollback and restore paused runtime configuration. Do not revive old publication/message queues.

## Follow-up activation attempt

The user explicitly asked to turn automatic replies on and persist until complete. The same saved job 8793405 was reopened, not duplicated. Its current saved status remains Inactive with no executions. The owned CreatorCrew page prepared the same restricted key in a masked field. No additional attempt to read its redacted value, export a protected secret or bypass the clipboard limitation was made.

Both setup tabs were preserved for handoff. The user was asked only to click Copy private header on CreatorCrew and paste into the prepared Authorization Value field in the existing cron job, then say done. The assistant can save/enable the job and perform the genuine scheduled-worker and public-reply checks once that paste is complete. No new campaign, delivery, paid call or permission expansion occurred during this follow-up.

