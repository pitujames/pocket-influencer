# CreatorCrew — niche desk and release-copy follow-up

27 October 2026, IST. The corrected release is live and its bounded deployment checks passed. This is not a whole-site production certificate.

## What was implemented

### Dedicated Trending & Outliers page

- `/discover`, discoverable from the main sidebar, mobile navigation and Ideas. Exactly two content sections: Trending in my niche; Outliers in my niche. Channel DNA supplies niche/audience/language/region context.
- Channel-owned saved references have strict direct video/post links, source publication/capture times, nullable public counts, specific niche relevance, inspected observations, a separate reach hypothesis, an original adaptation/opening and one experiment. No source is automatically fetched, downloaded or represented as watched.
- Search/platform filters; small/big/unknown creator filter. The 100,000-follower boundary is a product filter, not a quality or algorithm claim.
- Recent-pattern rule: 3 same-format videos, at least 2 creators, published within 14 days and checked within 7 days. This supports a supplied pattern, not proof of increasing platform-wide demand.
- Outlier rule: at least 3 distinct same-creator/same-format comparison snapshots observed at comparable ages (±50%, reference at least 1 day old), using their median views; 3× is a research threshold, not an algorithm weight. Missing/zero baselines cannot produce an invented ratio. Stale evidence remains labelled historical.
- Saved workspace video leads are explicitly **not verified trends**. The page is not a self-running trend crawler or a guarantee that current sources are available.
- Use this direction creates one private, unapproved idea project, carrying source, adaptation and uncertainty into Plan. Concurrent/repeated use does not create another project. DNA-change and owner checks prevent stale/cross-owner writes. Another creator's prices, venue/outcomes and footage do not become filmed facts.
- Manual video entry and optional reviewed batch import. Both are local validation/storage, not AI generation. Saved research is durable; no schema migration or rewrite of existing projects.

### Native Pro integration

- Adds `creatorcrew_save_research` for up to 6 complete reviewed findings, bound to the existing authorized channel and current DNA timestamp. It saves references, not approval, an idea, plan, media or a public send.
- Adds bounded `research` contract paging and structural write preflight. Existing idea/plan/reply contracts and server authorization remain enforced. Empty/probe/unreviewed/foreign writes are rejected; uncertain same-content retries are idempotent.
- Context reads include up to 3 bounded recent research summaries with explicit provenance and uncertainty. Ideas can use these as inspiration without treating them as verified fresh demand or filmed facts.
- The copied task asks the user-operated supported native host to research with included authorized browsing, present exact findings for review, then save through the connector. Manual JSON is only a fallback if that tool is unavailable. No model is launched by copying, no credentials are pasted, and no account rotation or paid fallback exists.
- Starter kit version `2026.10.27.2`; still exactly 8 generic source files. Existing connection grants/private files are untouched. Updated workflow was reviewed using skill-creator guidance; the packaged validator passed using the already installed Python with UTF-8 mode. The bundled alternate interpreter lacked PyYAML; no package was bought/installed to bypass this.
- **Real native Pro research generation and idea → complete plan → save → reopen remain untested.** Offline bridge/storage tests are not entitlement, native browsing or creative-quality acceptance.

### Official-channel links in copy

- Accounts has an owner-only official-profile editor with explicit creator confirmation. Strict known platform/host/profile shapes; no sign-in, redirect, tracking, post or credential URL is accepted as an official profile.
- In Publish → Review copy, an explicit action inserts confirmed profiles into unsaved drafts within destination limits. Own-platform links and existing exact links are omitted. Oversize additions explain the skipped link; approved text is not silently truncated.
- YouTube uses its description; other supported destinations use caption text. Instagram text is not a clickable link. Native profile buttons/Pinterest outbound destinations/Snapchat app actions are not misrepresented as this feature.
- Creator must review/save copy and renew the exact release approval. Saving profiles alone does not alter existing packages, approved releases or public posts.
- Live setup: saved the exact YouTube channel URL returned by connected-account health (`https://www.youtube.com/channel/UCFs3_HsjKCJ81gB_GdA7afQ`) and the Instagram/Threads profiles from their connected `tasteanddare` identities. Confirmation and successful save were observed in the actual UI, then a fresh reload/reopen preserved all three. Facebook, X, Pinterest and Snapchat profile fields were left empty rather than guessed. This is connected-identity-derived configuration, not fresh delivery or independent public-profile availability certification. No existing copy/post was changed.
- Pro-mode publishing no longer offers an API-generation button. Manual copy review stays usable with no paid fallback; the existing server-side subscription guards remain.

### Other repairs and release hygiene

- Real signed-in Ideas review still found the old card/calculator proposals, correctly labelled earlier/needs fresh review. I would not choose them as the promised next-level creative acceptance. A real flow defect was fixed: Pro mode previously showed a disabled API Update while notices asked the user to click Update. It now has an actionable “Find fresh ideas in my Pro” link, mode-correct DNA/review notices and non-misleading disabled-card labels. The regression covers old/DNA-changed data without running generation; existing ideas/projects are preserved, not silently replaced by hand-written samples.
- Compact mobile Pro label and no-wrap top-bar actions, found during phone-width review.
- Fixed an old randomized cookie-rejection **test**: its fixed replacement could equal the random original character. The test now always changes the character and asserts it differs. Authentication configuration/code was not weakened.
- Deployment manifest initially included a generated account-map PDF and empty temporary path. `output` and `tmp` are now excluded, without deleting any files. New read-only upload gate checks exact starter files, private/env/workspace/QA exclusion and unchanged website icon.

## Actual verification

- Final full offline regression: **869 passed, 6 intentionally skipped**, **132 passing / 6 skipped files** (138 files, 875 total cases), started **21:25:20 IST**, completed in 36.96 seconds. Six live-model/provider suites were not invoked. TypeScript passed in the final cloud build.
- New isolated PostgreSQL coverage: durable save/reopen, signed-out/cross-owner/channel rejection, stale DNA, atomic malformed batches, uncertain retries, one project per finding, immutable official-profile history, stale-tab rejection and zero external provider calls.
- Existing native-connector integration now exercises real private research saving, retry, canonical source storage, context return, denied foreign/unreviewed input and no AI/social actions. Contract paging/preflight tests cover research alongside existing contracts.
- Domain tests cover unsafe URLs, aliases/deduplication, missing/zero baselines, age/format/creator comparison boundaries, stale timestamps, unsupported causal claims and copy budgets/idempotence.
- Local optimized build compiled, but without production environment it emitted missing/default-auth-secret diagnostics. It is **not** used as secure production-runtime proof. The actual cloud build uses existing production configuration and must pass compilation, TypeScript and the exact-eight-source trace.
- Local desktop/390-pixel browser checks used **explicitly fictional fixtures**, with save/use blocked; these are not generated findings or live source evidence. Filters, clear/reset and expanded baseline/hypothesis evidence were observed. Mobile dialog and top-bar layout were inspected. Actual mobile devices are not certified by viewport emulation.
- Manifest gate: **326 files, exactly 8 starter sources, 0 forbidden/private/workspace/env/QA entries, 0 personal media/generated documents**, existing website icon hash unchanged. Source code contains a guarded local fixture; production must return 404 for it.

## Deployment notes and safety

- First candidate `dpl_HySRbEqfshuXrbih5zmy7uiQve1Q` (`creatorcrew-studio-ah3bz3m9i-pitujames.vercel.app`) built but passed **39/40** anonymous checks: the assistant endpoint returned 503, not the expected enabled-pilot unauthenticated 401. It was **not promoted to the public alias**.
- Diagnosis: the prior live release used deployment-only app flags, absent from project-level variable names/scopes. Restaging with an ordinary command did not inherit them. No secret values were printed, credentials rotated or project-level variables edited.
- Corrected main release: `dpl_AjGHqGDra7adS1jXwbvwscXgkhe6`, <https://creatorcrew-studio-rc5otpemb-pitujames.vercel.app>, retained. Final additional Ideas-flow repair: `dpl_8FgEEHB7PRzfoMeb6QF8VCdpRLnM`, <https://creatorcrew-studio-rijg0xo91-pitujames.vercel.app>. Both explicitly preserve build/runtime flags: automation paused true; Story publishing false; requested DMs false; external editor sharing false; assistant pilot true for its existing TASTE & DARE user only. No new user or scope was granted.
- Future releases must preserve those deployment-only values; do not silently promote a build that disables the pilot or removes the automation pause. Do not fix a failed smoke check by accepting a disabled pilot as a pass.
- Staged production-target builds use the existing production environment/backend, **not an isolated preview database**. Pre-promotion checks are app-anonymous and non-delivering.
- Prior public rollback target verified before promotion: `dpl_8jGge2KuqrU8wrxQPLHCRvQXePyN`, <https://creatorcrew-studio-27su52qog-pitujames.vercel.app>. No database migration means a rollback does not need to undo schema changes; new references/profile history remain private ledger records ignored by old UI.

## Remaining gates — not completed by this release

1. **Fresh research/creative acceptance:** genuine user-operated supported Pro browsing, exact finding review/save/reopen and full idea → complete plan → save/reopen. No real findings were fabricated to fill the live page; no current video was analysed or private retention inferred.
2. **YouTube advanced analytics:** a fresh read-only refresh of the original `creatorcrew` Cloud project still showed **Enable this API** and its Terms notice. No activation/Terms/billing/security control was clicked. Owner approval and then a fresh metrics-only query are still needed; the separate Gemini project is not a substitute.
3. **Timely automatic replies:** recurring scheduler/monitoring and old uncertain-delivery review remain missing. Automation stays paused. No paid hosting upgrade or global PC task was installed.
4. **Stories/requested-link DMs:** account eligibility, webhook subscription/configuration, per-release opt-in and eligible confirmed one-time delivery acceptance remain. They stay OFF; no follower-list bulk DMs, Stories or public test replies were sent.
5. **Drive/editors:** real restricted folders, claimed storage entitlement, named editor, permissions and second-user acceptance remain. Owner-side brief/link handling already exists; no personal media, invitation or Drive sharing was touched.
6. **Launch operations:** managed runtime baseline, actual backup/restore, alerts/load/real-device and full production two-user acceptance still need evidence. Offline isolation tests are not a production multi-user sign-off.
7. **Provider administration/platforms/business:** remaining Neon/Meta/recovery/exclusive ownership, X/Pinterest/Snapchat connection consent, real person-tag/collaboration delivery and pricing/payment decisions remain external decisions/acceptance. No purchases, consent or security/recovery changes were silently made.
8. **Older Mulund reel:** final export/audio clearance remains unavailable; it was not accessed or posted.

All work stayed in the CreatorCrew workspace apart from running already-installed tools/reading their instructions. No personal photo/video was opened, converted, moved, edited, deleted or uploaded. No new paid model/research/API activation, credit, trial, subscription or public social send occurred. Normal existing deployment/database/request quota was consumed; this is not a provider billing audit or a claim of zero infrastructure consumption. No unattended future worker or whole-site production readiness is claimed.

## Final checkpoint

- **Live:** <https://creatorcrew-studio.vercel.app/discover>
- **Final immutable release:** <https://creatorcrew-studio-rijg0xo91-pitujames.vercel.app>, `dpl_8FgEEHB7PRzfoMeb6QF8VCdpRLnM`, READY, created **21:25:11 IST**. Public promotion succeeded; a subsequent inspection of `creatorcrew-studio.vercel.app` resolved to this exact ID. The 21:05 main release above is retained, not the current alias.
- **Final staged smoke:** 40/40 passed at **21:27:29 IST**, app-anonymous through existing Vercel access. **Final public smoke:** 40/40 at **21:29:35 IST**, ordinary anonymous requests. The earlier main release also passed 40/40 staged/public. No failed check was waived. Production returns 404 for the fictional discovery fixture.
- **Actual production connector:** read-only stdio initialization/tool list/status passed **21:12:22 IST** for TASTE & DARE: subscription mode, `paidFallback=false`, `deliveryTools=false`, `modelCallsByCreatorCrew=0`. Eight listed tools including local connection-help and new `creatorcrew_save_research`. No native host/model was launched and no research save was called by this live check.
- A separate real read-only bridge check at **21:22:58 IST** reconstructed the production `research` contract in **1 bounded page**, verified its SHA-256 digest and exact required root fields (`requestId`, `dnaUpdatedAt`, `findings`). No write or model call occurred. This is transport proof, not research-generation acceptance.
- The same full status/tool-list/research-contract check passed again on the **final promoted release at 21:29:56 IST**, with the same TASTE & DARE channel, 8 tools, one digest-verified page, `paidFallback=false`, `deliveryTools=false`, `modelCallsByCreatorCrew=0` and no write.
- **Signed-in live page:** exact TASTE & DARE DNA context, 18 existing projects, both requested sections, filters and 6 historical video leads appeared. **Zero genuine fresh research findings** were saved; old own-channel/market references were not promoted to verified trends. This is deliberately an honest empty research state, not acceptance of a populated live trend feed.
- **Actual live write:** three connected-identity-derived official profiles saved and survived reload/reopen. No project/release/public-copy mutation was used for this test.
- **Fresh read-only health at 21:19 IST:** production Node v24.21.0 / bundled network client 7.29.1 still below the dated baseline; subscription mode retained; read-only analytics permission present but API service still disabled; automatic Stories/DMs OFF; worker emergency pause ON; webhook incomplete; 0 main posts and 2 delivery jobs need review. These were not cleared or retried to produce green badges. No preflight/sync/send or runtime/security setting was activated by this page read.
- **Final Ideas UI:** fresh reload showed the new actionable Pro refresh link, the mode-correct notice and “Needs fresh Pro review” instead of a misleading Update label. Following it opened `/settings/assistant?task=ideas#assistant-task`; TASTE & DARE was selected and Find my next idea was checked, with the existing 3 connections retained. No copy/download, generation, grant or save was invoked by this navigation. Prior card/calculator proposals remain historical, not newly certified creative output.
- **Visual proof:** `qa-discovery-live-2026-10-27.png`, `qa-official-profiles-live-2026-10-27.png`, `qa-ideas-pro-refresh-live-2026-10-27.png`; local clearly fictional mobile proof `qa-discovery-mobile-local-2026-10-27.png`. All remain excluded from deployment.
- **As-a-user review:** the two-section workflow is clearer and turns a usable adaptation into a private project, but I would not certify it as a finished daily research assistant until genuine recent examples, source inspection, useful adaptations and a real native save/reopen have passed. Offline correctness and a premium layout are not creative-value acceptance.
- **Rollback:** the preceding verified niche release `dpl_AjGHqGDra7adS1jXwbvwscXgkhe6` is the nearest rollback; the pre-niche `dpl_8jGge2KuqrU8wrxQPLHCRvQXePyN` remains available. Promote the appropriate exact known release if needed, then repeat smoke/pilot/readiness checks. No rollback or schema migration was performed.

**Result:** the niche desk, private research tool, official-profile configuration/copy controls and bounded repairs are deployed and checked. Fresh creative research, automatic delivery, advanced analytics, Drive/editor access and public-launch gates above remain real pending work; they were not labelled complete or enabled to manufacture a pass.
