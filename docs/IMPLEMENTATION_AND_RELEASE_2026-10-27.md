# CreatorCrew — implementation, live checks and remaining gates

27 October 2026, IST. This is a bounded release report, not a whole-site production-ready certificate. It supersedes older “pending deployment” notes for the changes listed here.

## Outcome

Reviewed changes were deployed to [CreatorCrew](https://creatorcrew-studio.vercel.app), checked first on an unpromoted candidate, then checked again on the public alias. Existing 18 projects and the two Thane publication records remain available. No new social post, Story, reply or DM was sent during this implementation/verification run. No paid model/research call, purchase, extra credits, hosting upgrade, OAuth grant or editor invitation was made. Ordinary build/storage/database/request quota is not a claim of zero infrastructure consumption.

## What changed

### 1. Engagement is part of the actual script

- Fresh generated plans now explain the opening promise, earned payoff and why a viewer can answer one relevant audience invitation. The spoken invitation must actually occur in the dialogue.
- Retention, genuine save-value, a specific sharing reason and natural platform packaging remain linked to the same episode. No fixed algorithm weights or reach guarantee.
- Optional pinned-comment suggestions are distinct private drafts, with a copy control and explicit manual-posting instructions. Copying is not delivery or pinning.
- Optional audience challenges remain proposals with rules, follow-through and consent/budget boundaries; an invented prize, likes threshold or future commitment cannot silently become public copy.
- LOC/LINK/DM fulfilment promises are held unless trusted application context confirms the exact video's approved delivery capability. A connected badge alone is not enough.
- Plan UI, exported editor brief, generation instructions and the downloadable native CreatorCrew workflow carry the same rules. This is workflow/prompt/validation improvement, not model training. Existing stored plans remain readable; older native clients retain compatible optional fields.
- The skill-creator workflow was used to align the native skill with the website's contract and safety boundaries. This does not prove live Pro creative quality.

### 2. Location replies and subscription mode

- Strict creator-confirmed public `https://share.google/<id>` venue links are accepted, in addition to supported Maps URLs. Credentials, control characters and unexpected query/fragment forms are rejected. No server-side redirect fetch is made; the UI does not pretend to independently verify the short-link destination.
- Simple LOC/location/confirmed-episode-link requests can use deterministic approved facts even when Connect Your Pro mode is active. Compound questions and complaints stay for review.
- The default background policy makes no model request. API-powered appreciation replies require a separate explicit opt-in; legacy policies without that opt-in do not silently spend. Native mode never activates an API fallback.
- Per-video approval, confirmed publication links, duplicate protection, own-account loop protection and reply caps remain enforced. Saving a venue does not enable a worker.
- Live: the creator-supplied New Dilli Zaika Restaurant, Thane link `https://share.google/TQ13DEf4ftre5GW95` was saved for both Thane records. On the social record it was reloaded and the exact persisted approved reply was observed. Automation remained OFF. No reply-delivery acceptance is claimed.

### 3. One project can select different platform videos

- Before delivery starts, owners can keep one base final upload and attach named platform-specific cuts. Edit and Publish show the selected file for each destination with owner-authorized media previews.
- Upload callbacks bind to the current source, base and mapping revision. Duplicate callbacks cannot activate repeated mappings; stale uploads are preserved but not activated.
- Mapping changes invalidate release review. Publishing claims and scheduled jobs must use the exact reviewed destination video.
- All mappings lock once delivery or scheduling starts. The existing YouTube-4K/social-1080p records were deliberately not merged, replaced or republished.
- Live: the social project's original filename and locked controls were observed. Real new rendition upload and provider publication were not run as tests; isolated database/callback coverage is not that provider acceptance.

### 4. Private Drive/editor handoff

- Project Library and Edit expose **Drive & editor brief**. Owners can save separate raw/exports folder URLs, editing instructions, references, target date and feedback without changing workflow stage or approving a video.
- Folder URLs are strictly validated/canonicalized. Private resource-key/token URLs, file/download/redirect links and identical raw/export destinations are rejected. Saved links are explicitly “access not verified.”
- Saves use owner isolation, revision checks and retry IDs; historic or malformed records are not silently overwritten.
- A separate project/channel-scoped view-only editor brief is implemented behind `CREATOR_EDITOR_SHARING_ENABLED=false`. An exact verified recipient would require an explicit owner grant; a link alone grants nothing. Revocation works while the gate is off. No real grant or invitation was made.
- Live: only the clearly named `CREATORCREW TEST — Full Journey` project received a QA-only draft handoff. Save revision 1, persistence after refresh, owner preview and a 390 × 844 phone viewport were verified. No fake Drive folder or sharing acknowledgement was saved. The test project's existing direct-upload workflow was preserved; this was not a full Pro plan test.
- This is not Drive OAuth, storage entitlement verification, automatic folder creation, editor uploads/notifications or Google permissions management. The claimed 50 TB and actual editor Drive access remain unverified.

### 5. Deployment and health clarity

- Connect Your Pro readiness no longer misleadingly asks an active subscription-mode user to connect an API key.
- Health explains that a configured secret is not a completed recurring worker, and daily Hobby cron is insufficient for the current 15-minute health window. No timer/service or hosting upgrade was installed.
- Vercel and local build commands now enforce the exact starter runtime-trace gate. The uploaded checker itself is allowlisted. Broad future-skill inclusion was narrowed; QA screenshots and all private/workspace connection material remain excluded.
- Starter version is `2026.10.27.1`. Exactly eight approved source files are traced. The generic ZIP additionally generates its hash manifest and empty-private-folder instruction; it does not contain a real private connection.

## Verification actually completed

| Check | Result / limitation |
| --- | --- |
| Full offline suite | **791 passed, 6 intentionally skipped; 125 passing files, 6 skipped files.** Final run started 08:04:29 IST, 35 seconds. Live model/provider suites were not run. |
| Repeat-run issue | A repeat run exposed a 10-second isolated PGlite migration startup timeout in the new handoff fixture. Its initialization allowance was aligned to 30 seconds without changing assertions; the final full rerun passed. An earlier replacement-upload test was aligned with the stronger lock message, preserving the negative checks. These test-only edits are excluded from deployment. |
| TypeScript | Passed, including the final deployed source. |
| Local optimized build | Passed. Local build lacked production auth environment and emitted default-secret warnings; it was not used as a working authenticated server. No production secret was copied into it. |
| Actual cloud build | Passed compilation, TypeScript and exact eight-file runtime trace, using `npm run build`. No local-auth warning appeared in the cloud build. |
| Vercel upload dry run | **314 source files; exactly 8 approved starter files; 0 forbidden/private/workspace/env/QA files; mandatory checker and vercel.json included.** |
| Candidate anonymous smoke | **38/38 passed**, with existing Vercel deployment access but no app session. |
| Public anonymous smoke | **38/38 passed** after promotion, without Vercel/app login. Covers availability, private-media/assistant rejection, disabled developer previews and unauthenticated publishing rejection, not successful delivery. |
| Signed-in live | Existing project count, persisted venue context, published-video lock, handoff draft save/refresh/owner preview, native-mode health wording, disabled sharing/automation controls and phone layout observed. |
| Security isolation | Isolated PostgreSQL tests exercise real owner/cross-owner denial, verified-recipient/minimal-view authorization, stale requests, revocation and callback races. This is not a real two-person production acceptance or penetration test. |

## Deployment and rollback

- Public alias: <https://creatorcrew-studio.vercel.app>
- Current immutable deployment: <https://creatorcrew-studio-krpkzwq3d-pitujames.vercel.app>
- ID: `dpl_CfsXkSwPnkzad85B43Z1Rr2sYZHu`, READY, created **27 October 2026, 07:55:46 IST**. Alias lookup after promotion resolved to this ID.
- Candidate used production-target configuration with domain promotion withheld. It was **not an isolated preview database**; pre-promotion checks were non-mutating/anonymous. Signed-in checks happened after promotion.
- Retained prior deployment: <https://creatorcrew-studio-kpudby5br-pitujames.vercel.app>, `dpl_5QZLh6hHKZ5ZttAEp8XwWk271ZFf`. Operator can promote that exact known-good deployment for code rollback, then repeat smoke/readiness checks. No migration was introduced; new optional artifacts should be preserved, not deleted as a rollback shortcut. No rollback was needed or executed.
- Applied safety flags: automation paused; Story publishing OFF; requested DMs OFF; external editor sharing OFF. Assistant feature remains ON for the existing TASTE & DARE pilot. No hidden paid fallback.
- No load test, independent backup restore or newly installed external alert service is claimed.

## What still needs the owner or an external service

1. **YouTube watch-time:** saved read-only scope is granted, but recent stored snapshots report YouTube Analytics API disabled in the original Cloud project `creatorcrew` (number `680103195298`). Owner must review/enable the correct service, then run a metrics-only acceptance. No need to share a password/API key. [Open the correct service](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=creatorcrew).
2. **Meta Stories and requested-link DMs:** the read-only preflight recorded 27 October 01:00:46 IST found the correct identity and saved publishing/messaging permissions, but Business Story eligibility was unconfirmed and this app's messages subscription was missing. Owner-admin login, webhook/security configuration and specific eligible delivery acceptance remain required. Do not enable bulk follower DMs.
3. **Background replies:** a recurring scheduler and external monitoring are not connected/verified. Production still has no recent completed heartbeat and two delivery jobs needing review. Those records were not cleared or retried to make the dashboard green. A deployment is not a scheduler. [Vercel scheduler limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) must inform a no-spend setup decision; no upgrade was authorized.
4. **Native Pro:** user directly operates the supported official assistant under the intended TASTE & DARE account, confirms the correct connector, and completes one private idea → full plan → save → website reopen acceptance. No Antigravity wrapper/worker, automated account rotation, quota pooling or paid API fallback. Quota monitoring is unavailable here. Other Pro providers are not certified. The existing direct-upload QA project was not rewritten into a plan project.
5. **Drive/editor:** supply the actual restricted raw and separate exports folders and exact editor login email. Review any new app grant/Google sharing at action time, then test with that real second verified account. An existing 50 TB claim is not proof of ownership/available storage. No password is needed in chat.
6. **Provider administration:** Neon activation/independent recovery, Meta administration and remaining account ownership dependencies need actual human verification. Historical accepted Vercel Primary/Google Owner access does not establish exclusive ownership of every service. No old owner/recovery path was removed.
7. **Runtime baseline:** signed-in production still reports Node **v24.21.0**, bundled Undici **7.29.1**, below the application's dated 24.22.1 security baseline. Local Node/dependency overrides do not patch Vercel's managed binary. Provider/runtime remediation and another live check are required.
8. **Other discussed scope:** Pinterest/Snapchat/X connection and supported tag/collaboration delivery need provider consent/acceptance; monetization pricing/payment decisions are still unmade; the old Mulund thank-you cross-post lacks an approved final export/audio clearance. Full mobile-device/new-user login, load, backup/restore, independent alerting and two-user production acceptance remain launch gates.

**Conclusion:** the listed application changes are live and bounded checks passed. “Everything is implemented, enabled and production-ready A–Z” would still be false. Pending provider identity, delivery, operations and business gates are not hidden as test passes.

## Visual evidence

- `qa-venue-saved-live-2026-10-27.png` — persisted approved social-record location reply; saving facts is not sending.
- `qa-youtube-venue-saved-live-2026-10-27.png` — the same creator-supplied venue saved on the separate YouTube companion; no delivery enabled.
- `qa-versions-live-2026-10-27.png` — original published source retained; replacement locked; new handoff entry visible.
- `qa-handoff-mobile-2026-10-27.png` — owner preview on the phone-sized viewport; no linked Drive folders or external access.
- Earlier food publication evidence is recorded separately in `.qa-temp/thane-food-2026-10-27/PUBLISH_RESULT_2026-10-27.md`; this release did not repeat those sends.
