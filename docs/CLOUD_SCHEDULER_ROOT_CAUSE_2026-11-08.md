# CreatorCrew cloud scheduler — 8 November 2026

## What actually failed on 7 November

The user authorized Facebook 18:00 IST, YouTube 20:00 IST and Threads 22:00 IST for the exact supplied Day 1 / Part 1/4 chicken-lollipop video. This was adequate authorization. Execution did not complete: the Threads native queue was observed with the correct 22:00 GMT+5:30 schedule and video; Facebook remained in the native scheduling dialog and YouTube's file-selection/upload interaction subsequently stalled. A CUA call was reported as timing out after approximately 11.7 hours. Later browser checks timed out too. Facebook/YouTube schedules were not confirmed. The user subsequently reported manually posting the reel: DO NOT post, reupload, reschedule or place this release into the new queue.

The precise underlying cause of the browser transport stall (sleep, disconnection or other runtime failure) is not established. It must not be presented as a diagnosed OS/network fault.

## Source-confirmed structural causes

1. `src/automation/status.ts` intentionally returns false for publication scheduling in `comments_only` mode. The channel's comment credential cannot authorize posting. There was no verified publication-worker connection for this request.
2. `src/app/publish/page.tsx` passed `replySchedulerAvailable()` as `PublishingDesk.schedulerReady`. A healthy comment worker could therefore make the scheduling UI look available although the actual scheduling action rejected it. This wiring has been corrected to use a channel-specific posting heartbeat.
3. The old `deliverNext()` starts uploading/processing only after `scheduledFor <= now`. It had no T-15 readiness gate or separately persisted preparation stage. Native YouTube uploads were launched from a browser request rather than a short durable scheduling action.
4. Falling back to assistant-operated native browser uploads tied the requested schedule to the local computer and browser session. Those unconfirmed steps were not a reliable cloud schedule.

## Implemented replacement

- New `scheduled_release_v1` jobs in the existing database. No database migration is needed.
- Immutable bindings to owner, channel, destination account, source, selected video, saved copy, explicit release approval and UTC release instant. One publication per project/destination; atomic claims and a channel lease prevent duplicate dispatch.
- Schedule saving is a short server action, not a video upload. The video must already be confirmed in private cloud storage. Minimum 30-minute lead, maximum 28 days.
- YouTube: upload privately and submit native `publishAt` early. Read back the exact private schedule and processed state; later confirm public visibility separately.
- Facebook: early unpublished Page-video upload with `scheduled_publish_time`. Read back `published`, exact timestamp and processing state. An ID alone is not confirmation. This existing Page-video API path is used; no unverified Reels-specific scheduling contract is invented.
- Threads/Instagram: create media containers at T-30, persist their identifiers and processing state, aim for confirmed readiness by T-15, publish only that recorded container on a due cloud tick. No native API scheduling support is claimed for these containers.
- For a 17:00 IST post: container preparation starts by 16:30, readiness is checked at 16:45, release is due at 17:00. Native provider schedules are handed over earlier when possible.
- Cloud worker requests no AI generation. Legacy post/Story/DM/reply-test queues are not executed by this worker; comments-only mode is preserved.
- New channel-only HMAC wake-up key and `/api/automation/schedules/tick`, distinct from the comment key. Explicit setup review, purpose/ownership checks and revocation are enforced. The root secret is neither downloaded nor shared.
- State/history: pending, preparing, processing, ready, native_scheduled, published, failed, needs_review, missed, cancelled. Readiness and publication receipts remain different. Provider failures are sanitized.
- A lost remote response or stopped in-flight worker enters needs_review. No blind retry or automatic late post. Two-minute late limit for cloud release; provider-owned schedules are read/reconciled rather than uploaded again.
- Private source retirement and release changes remain locked while scheduled work is outstanding.
- New `/settings/scheduler` setup and per-project schedule timeline. It explicitly says a PC/browser can be offline after cloud upload; the cloud/provider must remain connected. Minute-based dispatch is not an exact-second or outage-free guarantee.

## Verification actually performed

- Initial focused scheduler regression set: 92 offline tests passed.
- Final full offline suite: 170 files passed, 6 live suites skipped; 1,230 tests passed, 6 skipped, zero failures. This includes 21 real isolated PGlite scheduling tests, provider-payload tests, timezone/credential tests and screen-render checks.
- TypeScript check passed. Next.js production build compiled and generated 58 routes/pages. Local builds without deployed auth environment log the existing default-secret warning; no local secret was created or a production secret read.
- Runtime starter trace: exactly 8 approved starter files. Companion trace: exactly 12 approved files.
- Deployment dry manifest: 446 files, 0 forbidden paths, 0 user media/generated documents. Both pre-existing public icon copies match the approved hash. Four local Antigravity operator files were explicitly excluded from tracing; they are not deployed.
- Local Vercel connectivity initially failed certificate validation. Node's documented `--use-system-ca` restored use of the existing Windows trust store. TLS verification stayed enabled, no certificates/security settings were changed, and no credential caches were inspected.
- Final preview: https://creatorcrew-studio-90g4ax2n5-pitujames.vercel.app (`dpl_ArETSHpXPpSCGaLhTdFtdbF6xRU5`). Build, typecheck and both package traces passed. 60/60 anonymous/non-delivering smoke checks passed; evidence `.qa-temp/cloud-scheduler-preview-smoke.json`.
- The first preview had 59/60 passing: the older assistant endpoint was disabled by that preview's environment and correctly returned 503 rather than expected 401. The final preview explicitly matched the production assistant-enabled flag and passed all 60 checks; the security expectation was not weakened.
- Production feature flag CREATOR_SCHEDULES_ENABLED=true was added; no other runtime flags or secret values were changed. No channel posting grant was created and no release entered the new queue.
- Production deployed and Ready: `dpl_7F7s4aN9LbDBNczTrp8vACS1Bfvz`, https://creatorcrew-studio-peb406gcs-pitujames.vercel.app . Public alias https://creatorcrew-studio.vercel.app was inspected and resolves to this exact deployment. Created 8 November 2026 11:02:55 IST.
- Production anonymous smoke checks: 60/60 passed, evidence `.qa-temp/cloud-scheduler-production-smoke.json`. New scheduler API rejects missing credentials with 401; the local fixture route returns 404 in production. No authenticated app session or public send was used in these checks.
- The earlier local Google sign-in token-preservation repair (`account.updateAccountOnSignIn=false`) is included and its real isolated SDK tests passed in the full suite. It prevents future basic-login token downgrades but does not restore a previously lost YouTube integration grant.

## Remaining activation and acceptance

The code being deployed does not itself connect a scheduler. Production needs the non-secret `CREATOR_SCHEDULES_ENABLED=true` flag, a specifically approved channel posting grant, and a separate free cron-job.org GET every minute with that private posting header. The existing comment job/key is unchanged. Sharing this new posting-scoped key requires the creator's specific review; do not silently expand the comment key.

The creator has now explicitly approved the new channel-only posting key and separate free cron-job.org setup. Supported browser access recovered. In the signed-in production scheduler UI, TASTE & DARE was selected, its explicit posting checkbox was checked and Prepare posting scheduler header succeeded. The private value remained redacted and was never written to chat, logs, source or this report. The existing cron-job.org job list contains the comments-only job 8793405; it was left unchanged. A NEW unsaved posting-job form is prepared with the schedules/tick URL, GET, every minute (* * * * *), response saving OFF, and an Authorization header with its Value still EMPTY. The copy button reports success but the browser-control clipboard is empty: supported keyboard paste failed, and an opaque clipboard relay returned no items. No secret was read from page state or credentials, and no workaround or empty-key activation was attempted. A single manual Copy private header -> Authorization Value paste was requested; both tabs are preserved for that handoff. The production Check cloud posting worker action explicitly returned: Posting worker has not completed a recent run. Scheduling is unavailable. Thus the channel grant is prepared, but no posting cron job, completed worker heartbeat or operational scheduling is confirmed. No new public test post was sent. Actual provider upload/schedule acceptance for the connected accounts, cancellation/reconciliation and a fresh independent due-time delivery remain live acceptance gates. YouTube previously needed reconnect; a browser Studio login is not proof of the API's upload scope.

One-time reviewed setup guide: `docs/POSTING_SCHEDULER_ACTIVATION_2026-11-08.md`. Live setup page: https://creatorcrew-studio.vercel.app/settings/scheduler . Feature code being live is not a verified enabled background service.

Sources checked: [YouTube video status/publishAt](https://developers.google.com/youtube/data/reference/rest/v3/videos), [Meta's official Threads collection](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api), [Facebook Video publishing reference](https://developers.facebook.com/docs/video-api/guides/publishing/), [Node system trust support](https://nodejs.org/learn/http/enterprise-network-configuration). The Facebook guide was rate-limited during this session; Facebook API behavior is therefore conservatively read back and still requires actual account acceptance. No secondary-source claim is treated as live proof.


## Follow-up after creator requested autonomous completion

The creator asked the operator to finish without further questions while they sleep. This did not supply the missing pasted key. One bounded supported alternative was checked: the cron Authorization field's browser context menu produced no paste option. The service's supported Import from cURL dialog accepts pasted command text only, not a file, so it does not remove the same clipboard dependency; the empty dialog was cancelled without importing. No protected field was exposed, no clipboard/credential cache was read through other tools, no native security/UI workaround was used, and no empty-key job was saved. The posting job remains an unsaved prepared form; Authorization Value is empty. The last authenticated worker check remains unavailable/no recent completed run. Both setup tabs are preserved. No new approval is needed; actual private paste is the unresolved operator-access step. No release was queued or sent.
