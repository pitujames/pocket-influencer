# Operations and held launch gates - 8 November 2026

This is a recovery checklist, not evidence that a production restore, external alert or capacity test has passed. It starts no job and contains no credential.

## Normal daily status

Open https://creatorcrew-studio.vercel.app/settings/operations for advanced setup diagnostics. The former /settings/readiness address now shows creator channel performance. Read Comment replies and Scheduled posts separately for the exact channel. A recent completed comment check cannot certify scheduled posting or that every comment has been answered. Review account permission, actual publication receipts and capture times separately.

The existing comments cron is job 8793405, every two minutes, comments-only scoped header and response saving OFF. It was preserved. **9 November update:** separate scheduled-post cron **8823636** is now enabled every minute with response saving OFF. The creator completed the approved private paste. Actual matching-channel worker completion was verified at 05:30:58.645 UTC and 05:32:22.349 UTC. See HELD_GATES_PROGRESS_2026-11-09.md. This closes background activation, not real timed provider-delivery acceptance. No old queue may be enabled as a workaround.

The protected /api/automation/health endpoint now reads actual active scoped workers in comments-only mode. It returns counts only; 503 can mean an unavailable/stale scoped worker or a delivery needing review while comments remain healthy. Anonymous requests remain 401. Do not paste the root operator key into a third-party scheduler, report, URL or chat. External alert installation remains a separate owner-controlled access step.

## Failed or uncertain delivery

1. Open the saved project and original platform receipt.
2. Check the original upload before any retry. Preserve provider IDs, dates and uncertainty history.
3. Existing Facebook uploads now have Check public status; this checks the original ID without uploading another video. YouTube needs its legitimate account grant before its corresponding check can succeed.
4. Native accepted YouTube/Facebook schedules must be changed/cancelled in their provider UI. A local pause, closed browser or app rollback does not remove them.
5. A missed/failed Story or message must not republish the main reel. Do not turn on private messages, Stories or old global queues to remove a warning.
6. Two historical Channel Intro reply/test jobs remain held. No destination or recipient should be invented to clear them; no automatic resend was attempted.

## Rollback

Latest verified UI release (10 November IST): **dpl_BdFsnyjD8wQaSe1kNXkxGGTbPcST** / https://creatorcrew-studio-2wo5xz5wg-pitujames.vercel.app. Channel Health replaces technical readiness in the normal journey; incomplete Gemini/Meta AI launch/setup is explicitly paused as WIP. 1,342 offline tests / six live skips and 69/69 public gates passed. Current private live figures were not inspected because the test browser was signed out. No new model/provider collection, grant, schema, worker-mode or public-delivery change. Rollback **dpl_5ZrasWksTmyRkvfWFkzX4NSxyXJN**, retaining the creative workflow but predating Health/WIP. See CHANNEL_HEALTH_AND_PRO_STATUS_2026-11-10.md. Keep receipts and queues intact. Older entries below are history.

Latest verified creative release (10 November IST): **dpl_5ZrasWksTmyRkvfWFkzX4NSxyXJN** / https://creatorcrew-studio-kc88hif36-pitujames.vercel.app. Public alias and 68/68 access checks plus identity-only Google login initiation verified. 1,333 offline passes / six live-model skips; actual signed-in channel-page read and fictional desktop/mobile creative-flow review completed. Rollback: **dpl_CYcEbY2GNx6TfxUX8P811ZZo15kV** / https://creatorcrew-studio-k090a29o3-pitujames.vercel.app. No schema migration, worker/permission change, live generation or public social delivery occurred. Read CREATIVE_STUDIO_RELEASE_2026-11-10.md; preserve receipts, source history and queues. Existing held launch gates remain open. Older entries below are history.

Latest verified public release (10 November IST): **dpl_CYcEbY2GNx6TfxUX8P811ZZo15kV** / https://creatorcrew-studio-k090a29o3-pitujames.vercel.app. Ready alias, 68/68 public access gates and identity-only Google initiation verified; 1,319 offline tests passed with six live/model skips. Immediate rollback: **dpl_GtWchpAN7HujjZsPbmGHSnDPrHCm** / https://creatorcrew-studio-pve06otlk-pitujames.vercel.app, retaining Unicode-safe source saves but lacking the final complete platform counts. Read CREATOR_WORKFLOW_REPORT_2026-11-10.md before proceeding: the creator subsequently approved the exact read-only reload and the signed-in platform counts were verified. Separate AI-generation, native account-total and public-launch gates remain open. Preserve workers, receipts and idempotency; do not replay jobs. Older rollback entries below are historical.

Current verified creator-workflow release: **dpl_99E7G32sC4JjqEwZr2ecdSB2EQQf** / https://creatorcrew-studio-67mqgvrrg-pitujames.vercel.app. Public alias and 68/68 access checks plus identity-only Google initiation verified. Retained rollback: **dpl_7eRUAm6bYezRvv7oTamEcLMVpZqh**, which keeps the five-workspace layout and Google login repair. See CREATOR_WORKFLOW_FIXES_2026-11-09.md for actual private acceptance, source limitations and the failed connected-source check; do not replay jobs or unpause queues on rollback.

Earlier verified release (9 November, 14:31 IST): **dpl_7eRUAm6bYezRvv7oTamEcLMVpZqh** / https://creatorcrew-studio-atm4aqv3i-pitujames.vercel.app . Public alias, 67/67 anonymous checks, safe Google login initiation and actual signed-in navigation through the five new workspaces were verified. See FIVE_WORKSPACES_RELEASE_2026-11-09.md. The creator's fresh signed-in TASTE Home was observed; Google Accounts/security pages were not accessed.
Previous exact deployment / rollback: **dpl_4k2bvmQJPDPVMvaGm9aksbknvLk1** / https://creatorcrew-studio-had9dr87u-pitujames.vercel.app . It keeps the urgent login fix but predates the five-section layout. The older dpl_4ThAQ2SyDubDoQTFmZyhHeFPDwgB reintroduces the inherited-grant Google login failure after Drive consent and should not be used casually.

Prefer a forward repair. If reverting, first inspect active/native schedules and uncertain receipts. Preserve current comments-only separation and the original delivery ledger; never reopen an old global queue. Reverting cannot cancel provider-held schedules. Older code also lacks the new Facebook processing readback, so never treat its old success label alone as a fresh public confirmation. There is no schema migration in this release.

## Production backup and restore - HOLD

A real managed database backup/restore has not been verified. Do not claim the isolated PGlite acceptance suite is that production drill. Do not create an unprotected plaintext dump in this repository: authentication/provider credential records can be present in a full database.

Use the existing owner's managed database controls only after verifying the actual free entitlement, protected retention and access. Stop on billing, a new agreement, new security access or a destructive production restore. Restore into an isolated branch/environment first, with all public workers, provider writes and model generation disabled. Verify owned project/artifact relationships, source/video mappings, selected copy, approvals, schedules, comments/receipts, capture times and cross-user denial. Preserve old IDs/idempotency and uncertain statuses; never replay a restored queue. Check that private media still resolves without deleting an original. A database backup is not a copy of a Drive/Blob master video. Record only counts, IDs of the protected backup facility and redacted results, not tokens or private dumps.

No production restore, backup purchase, credential export or media deletion occurred in this work.

## Remaining acceptance needing the creator or provider

- A NEW specifically authorized real timed release. The posting private paste and completed cloud heartbeat were verified on 9 November; provider preparation/due-time public receipts still need acceptance. The already manually posted 7 November reel is excluded.
- **9 November:** legitimate user-operated YouTube reconnect and fresh advanced analytics on GREY are now verified (four platform snapshots; YouTube advanced:verified). A new actual timed upload/reply receipt is still a separate acceptance check. Preserve the user's personal handling of Google security screens; see HELD_GATES_PROGRESS_2026-11-09.md.
- **9 November later update:** native Drive consent, identity and capacity are verified (tasteanddare@gmail.com; 5,120 GB, 27.96 GB used). Actual fresh upload/preview/provider retrieval, legacy archive/retirement acceptance and named-editor/second-user checks remain held. GREY's website source could not be read; Day 1 archival is unconfirmed and must not be blindly retried. A private Drive-upload test project is prepared, not yet uploaded.
- User-operated included Pro/Companion generation, selected-answer return, full saved plan and reopen; no wrapped consumer worker or account rotation.
- Fresh source/footage-reviewed research and useful original adaptation. Current stale YouTube metadata is not six-platform trend evidence.
- Supported Story/messaging eligibility, webhook and approved delivery acceptance. The fresh 8 November preflight still did not confirm Business Stories or the messages subscription. Liker-only bulk outreach remains unavailable.
- A real independent verified user, physical mobile/device export/audio checks, protected restore, independent failure alerts and load/recovery capacity evidence. Existing anonymous smoke and responsive viewport checks are limited evidence.
- Remaining service ownership/recovery and pricing/payment choices. Do not remove old owners or recovery paths, accept agreements, activate a paid API or buy a plan while the creator is absent.

No additional permission questions were sent to the absent creator. These gates remain explicitly held; working parts were repaired, tested, deployed and checked independently.
