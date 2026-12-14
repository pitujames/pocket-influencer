# Production hardening - 8 November 2026

Status: implemented, verified and deployed to production. The exact release and genuine signed-in checks are recorded below. Owner-dependent gates remain; this is not full-product production-ready sign-off.

## Completed implementation

- Health page now separates each owned channel's comment worker and posting worker. The old global heartbeat no longer makes healthy scoped comments look stopped.
- Publish resolves its owned project first, then reads exactly that project's release, reply policy and channel readiness. An empty/foreign project cannot inherit a different healthy channel.
- Comment and posting health require an enabled current-owner grant, correct purpose/channel completion, configured worker credential and no emergency pause. Revoked grants and stale/dispatch-only evidence fail closed.
- Root-authenticated operator health aggregates actual enabled scoped workers in comments-only mode. It exposes counts/status only, no channel identities, private key or recipient data. Legacy execution queues and credential scopes were not expanded.
- Missed/failed/stopped new scheduled-release jobs and overdue main schedules are visible in read-only health. Future processing is not mislabeled failed. The legacy runner's delivery-type list was intentionally unchanged, so this alert improvement cannot execute new or old queues.
- Provider-held YouTube/Facebook schedules have truthful public-not-yet-confirmed labels and native cancellation guidance. The UI no longer offers a misleading local cancellation for an accepted Facebook native schedule.
- Facebook immediate publication now checkpoints its original video ID and requires both published=true and processed/ready evidence. Upload ID alone is not a public receipt. Existing upload status can be read through an owner-scoped action without uploading another video; concurrent receipt/ownership changes are protected.
- Base and platform-cut uploads can be stopped. Drive has a two-minute inactivity watchdog, resumes the same file/request identity, and never finalizes a partial transfer. Blob cancellation uses its existing supported SDK signal.
- Project changes abort the old upload, clear selected media/progress, and stop old results navigating into a different project. Stale storage-status responses cannot override the new project.
- Selected-file playback is local before upload, with a clear unsupported-codec message. This helps check picture/audio before spending cloud storage; it does not add licensed music or certify copyright/export rights.

## Verification

- Final complete offline suite: 1,268 passed, 6 live/model tests deliberately skipped, zero failures. Production DB access was overridden with an unreachable local URL and all live-model flags explicitly disabled. Evidence: .qa-temp/production-hardening-2026-11-08/full-tests.final.json .
- The first complete run exposed a fixture that supplied a heartbeat without the newly required grant. The fixture was strengthened to assert denial first, create the synthetic grant, then assert approval; no production guard or assertion was weakened.
- New actual isolated PGlite coverage exercises owned/foreign/signed-out reads, revocation, owner change, separate purpose/channel binding, current-project routing, native schedule states, stalled/overdue queue detection, root-health aggregation, original Facebook receipt reconciliation and concurrent changes.
- Upload interruption/resume and Facebook processing use mocked transport only, never actual social sends. A final small late-progress cleanup guard was followed by all five upload tests passing again.
- TypeScript passed. Next production build passed. Starter runtime trace: exactly 8 approved files. Companion runtime trace: exactly 12 approved runtime files.
- Production dependency audit via the official npm registry: zero reported vulnerabilities. This is not a penetration test or a guarantee against unknown issues.
- The pinned Windows TypeScript 7.0.2 executable was missing locally. Restored only that file from Microsoft's official npm tarball after matching the exact package-lock SHA-512; dependency versions/lockfile and Windows security settings were not changed.
- Upload manifest: 452 files, exactly 8 starter sources, zero forbidden/private paths, zero user media/generated documents. Both existing brand icons remain unchanged.
- Local desktop and 375px phone checks used explicitly fictional data with real DB access blocked. Separate worker states rendered correctly. Phone document/main width 360px within a 375px viewport. A tiny generated invalid MP4 exercised the clear codec-error path; transfer remained disabled. No personal media was selected, read or uploaded.
- The supported browser file-chooser call took approximately 3,932 seconds despite its requested 15-second timeout. It eventually completed the synthetic local selection. This is a browser-control stall; no OS/network cause was established. No further file-picker attempt is authorized by the operator runbook; avoid relying on assistant-operated native upload for timed delivery. Temporary viewport was reset, local QA tab closed and dev server stopped.

## Held without asking the absent creator

- Posting cron's private header paste remains incomplete; no new cron job or completed posting heartbeat, no real scheduled-release acceptance. Existing comments cron was preserved.
- YouTube requires legitimate reconnect; no Google warning/permission/account control was bypassed.
- Drive account grant, capacity, live upload/archive/cleanup and named-editor permissions remain unverified. No original or website video was deleted.
- Fresh Pro generation/real installed-Companion journey remains unverified. No consumer model was wrapped, launched as a worker, rotated or charged.
- Fresh multi-platform trend/outlier inspection is not fabricated. Current references remain labelled stale/metadata-only until genuine review.
- Automatic Stories, requested DMs, first-commenter private campaigns and external editor sharing remain disabled. No bulk liker/follower messaging.
- X/Pinterest/Snapchat account consent/delivery, true person-tag/collaboration acceptance, production backup restore/load/independent alerting and monetization decisions remain gates requiring supported services, owner action or separate acceptance.
- No new video was published. The manually posted 7 November reel must never be reused or duplicated as a scheduler test.

## Rollout checkpoint

Previous live deployment / rollback reference: dpl_7F7s4aN9LbDBNczTrp8vACS1Bfvz, https://creatorcrew-studio-peb406gcs-pitujames.vercel.app .
Preserve current comments-only mode and its existing unpaused comment worker; do not reactivate legacy posting/message queues. Stories, requested DMs, comment-thanks private campaigns and editor sharing stay false. Assistant pilot, Drive implementation and new schedules feature stay enabled without claiming their missing live acceptance complete.

Append exact preview/production IDs, anonymous smoke and supported signed-in read checks after they genuinely finish. No new account/security permission, purchase, paid model/research/API activation, public social action or unrelated filesystem/media access occurred in this hardening work.


## Final live rollout and acceptance

- Preview Ready: dpl_AnZg9pErufkmyjfB59kv6z3htcVm / https://creatorcrew-studio-3oqy1hlsu-pitujames.vercel.app . Preview checks: 60/60 at 2026-11-08T15:02:11.351Z.
- Production Ready: dpl_7xeLndg7xQtGaP6MFHgGg6mnYPUf / https://creatorcrew-studio-l31yw2qg2-pitujames.vercel.app . Created 2026-11-08T20:32:45.854000+05:30 IST.
- Production was first deployed without domain promotion, then passed 60/60 app-anonymous candidate checks at 2026-11-08T15:07:56.578Z.
- Before promotion, the public alias still resolved to the known previous deployment dpl_7F7s4aN9LbDBNczTrp8vACS1Bfvz. The exact tested candidate was promoted successfully. A separate post-promotion inspect confirmed creatorcrew-studio.vercel.app resolves to dpl_7xeLndg7xQtGaP6MFHgGg6mnYPUf.
- Public domain: https://creatorcrew-studio.vercel.app . Public anonymous checks: 60/60 at 2026-11-08T15:09:45.862Z. No signed-in cookie, delivery key or model request was used in those smoke checks.
- Current runtime preserved and observed: Node v24.22.2, bundled network client 7.30.1. Current comments-only mode remains unpaused; old global posting/Story/DM queues are not activated. Both runtime and build retained the existing assistant pilot, Drive implementation and new-schedules flags; Stories, requested DMs, private comment-thanks campaigns and external editor sharing remain OFF.
- Genuine signed-in health UI on the new release showed TASTE & DARE / Comment checks running, actual scoped completion 2026-11-08 15:08 UTC; Scheduled posts separately stated no recent completed posting run / scheduling unavailable. The confusing global-worker display is fixed on production.
- Fresh Instagram read-only preflight at 8 November 20:41:19 IST matched the connected identity and existing publishing/messaging permission. Business Story eligibility remains unconfirmed and app messages subscription still not found. No subscription, permission, webhook or account setting was changed. Stories/DMs stay OFF.
- Genuine Facebook status read through the new Check public status action on existing GREY project d6303895-51a3-4157-8630-bb56aa5f2d1e returned: Facebook confirmed this video is public and processed. Original existing URL https://www.facebook.com/938951229018111 . It did NOT upload or repost a video. This confirms the new readback with this account, not acceptance of a new Facebook upload or future schedule.
- Live phone viewport checks: Publish and Readiness both had document width 360px within a 375px viewport. The first attempted Readiness resize still reported desktop dimensions, so it was not counted; a subsequent completed resize/state read confirmed the actual phone width. This is viewport emulation, not certification of a physical device. Temporary viewport reset afterward.
- The live Readiness page is preserved as the user-facing verification page. Existing older private-header/unsaved cron-form tabs were no longer present in the browser inventory; no posting cron job was created. Reopen/prepare that one-time setup when the owner can perform the private paste. The specific key-transfer approval is already received; do not ask for it again or claim it remains unapproved.

## Actual remaining gates

Posting cron transfer/first completed tick/one newly authorized timed release; YouTube legitimate reconnect and fresh analytics/comments; Drive/second-editor native permission and live transfer; user-operated fresh Pro/Companion creative acceptance; genuine fresh reviewed multi-platform research; supported Story/messaging/tagging delivery; production backup restore, independent alerts/load/real-device acceptance; remaining service-ownership and monetization decisions.

No public video, comment, Story or DM was sent by this hardening release. Only the pre-existing authorized background comment worker continues its own saved policies. No user media was read, changed, deleted or uploaded. The synthetic local file-picker test created no platform publication or Drive master. No purchases, new paid service/API/model/research activation, new account permission or security setting changes occurred. Deployment and ordinary read-only hosting/social requests use the existing service allowance; a full account billing audit was not performed.
