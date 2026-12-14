# CreatorCrew production audit — 30 October 2026

Status: final repaired release deployed; 967 offline tests and 49/49 staged and public smoke checks passed. External acceptance gates below still prevent whole-product production sign-off.

Current production: https://creatorcrew-studio.vercel.app → `dpl_5hR2JBhP8vpmG5mTjfup5VgkXcoG` (https://creatorcrew-studio-5apnezs67-pitujames.vercel.app).
Immediate previous patched deployment: `dpl_GjATkcwbiZt6N14bbQywr8MiabCi`. Restoring it would reintroduce the research relevance defect, so prefer a forward fix.

## Boundaries

No paid model calls, paid research, purchases, new API activation, permission/security changes or public social sends were made for this audit. Existing projects and Channel DNA were preserved. Automatic delivery remains paused. The previously paused Facebook publication was not resumed. All local artifacts stay inside the CreatorCrew folder; unrelated personal media was not inspected.

## Repairs in this candidate

1. **Authentication dependency:** updated Better Auth 1.7.4 to 1.7.7, including its lockfile. The official npm advisory service reported advisories for the older dependency. The critical/high advisory configurations involve plugins not enabled in this application; no successful account takeover was demonstrated here. The same dependency review reports zero known advisories after the patch. That result does not exclude undisclosed vulnerabilities.
2. **Release authorization:** publishing, scheduling and the background worker now check the exact destinations included in the current approved release. An Instagram-only approval cannot authorize a YouTube send. The release review exposes explicit destination checkboxes and prevents approval with zero destinations. Historical legacy projects retain their existing compatibility behavior until they have an explicit release review.
3. **DNA research:** bounded YouTube research combines local niche and people-led food-challenge queries when the channel DNA calls for that format. It samples available small and big creators and compares age/duration-matched public uploads. Missing comparisons remain unavailable; no watched-video findings or causal explanations are invented.
4. **Research to original idea:** fetched references can open a review form with source identity, original timestamps and public counts preserved. The creator must confirm the actual format and supply observations and an original adaptation. Filters and counts use the same source set. Unsaved notes have an inline keep/discard decision, and uncertain retries retain the same capture time.
5. **Analytics freshness:** sync status is ordered by its last update, rather than original job creation time, so a freshly refreshed older job is not hidden by a stale newer job.
6. **Readiness recovery:** attention items link directly to the affected project's Publish or Engage page. The report exposes Drive setup and acceptance separately. It does not claim an unverified integration is ready.

## Tests and observed user journeys

| Check | Observed result | Limit |
| --- | --- | --- |
| Full offline regression | Final follow-up: 967 passed; 6 live tests skipped; 144 files passed, 6 files skipped; zero failures | Skipped model/network suites are not live acceptance |
| Dependency advisory review | Zero reported advisories after the patch | Public package metadata only; not a penetration test |
| Existing signed-in Home, Foundation and Ideas | Loaded; channel DNA present; stale ideas labelled | No fresh native Pro generation |
| DNA research on existing production | 12 real public YouTube references fetched and saved | Metadata, not watched footage; this run used the previous search implementation |
| Connected analytics refresh | Four recent projects returned sync results | Advanced YouTube analytics still returned service-disabled |
| Private connector | TASTE & DARE bound correctly; eight tools; research contract checksum passed; no write/model call | Does not prove native Pro idea-to-plan generation |
| Real private upload | 3,503-byte public synthetic MP4 uploaded into CREATORCREW TEST — Full Journey | No personal footage, large-file or public delivery test |
| Private playback | Browser decoded video: readyState 4, 2×2 pixels, duration 0.156009 seconds, no video error | Tiny fixture only |
| Saved publishing copy | Internal DO NOT POST title and QA caption persisted after reload; project advanced to Publish | Release not approved; no public send |
| Destination selection | Connected YouTube/Instagram available; disconnected destinations disabled; unselected targets excluded; empty approval disabled | Local visual fixture plus database/worker tests |
| Mobile release/research review | 390×844 viewport; no horizontal document overflow; prefilled form remained usable | Browser viewport test, not a physical-phone export test |
| Final live mobile Edit page | 390×844 viewport, 375px document width; attached fixture, replacement picker and publishing handoff visible | No physical-phone gallery or Edits export acceptance |
| Source review recovery | Keep editing retained notes; explicit discard removed only fictional unsaved QA notes | No live finding fabricated/saved |
| Fresh comment sync | 8 real comments imported; Instagram, Facebook, Threads and YouTube confirmed | No AI or public reply; one Threads comment lacked text and stayed for manual review |

Private upload project: `cc8b947c-ab79-4db3-957f-96f1d3ea13bb`.
The small synthetic test upload remains private in the named test project. No provider delivery was requested.

Proof artifacts: `qa-reference-review-2026-10-30.png`, `qa-mobile-reference-review-2026-10-30.png`, `qa-live-mobile-upload-2026-10-30.png`, `qa-live-reference-review-2026-10-30.png`, `qa-live-outlier-evidence-2026-10-30.png`; regression and connector reports are under excluded `.qa-temp/`.

## Follow-up discovered by the live acceptance run

The first improved search returned real public metadata but also unrelated gaming, craft and fireworks results for its broad food-challenge query. It also included the creator's own uploads. A high public-view comparison on an unrelated video is not useful niche research. That run failed the usefulness check; it was not accepted merely because the API returned success.

The follow-up filters clear topic drift from public titles before creator-baseline requests, uses a quoted food-challenge query, balances the two search intents within twelve saved references, excludes the connected YouTube channel ID, and applies the same relevance rule to historical cached responses without deleting them or changing capture times. Existing old responses therefore stop populating unrelated niche cards without needing another quota-consuming query. This is a conservative title-topic filter, not a semantic video review; unrecognized food names and ambiguous titles may be omitted. No big-creator quota or minimum result count is fabricated.

Regression cases include the actual misleading title patterns, local Marathi text, a non-food software channel, own-channel exclusion, and preservation of stored raw evidence. 967 tests passed after these changes; typecheck, production build (48 entries) and eight-file starter trace also passed. The old automatic-reply test's review link now correctly opens Engage rather than Publish.

The exact tested follow-up is now live: `dpl_5hR2JBhP8vpmG5mTjfup5VgkXcoG`, https://creatorcrew-studio-5apnezs67-pitujames.vercel.app , created 09:08:20 IST on 30 October. It passed 49/49 staged checks, was promoted, passed 49/49 public checks at 09:11 IST, and alias inspection matched this identity. The final manifest contained 361 entries, exactly eight starter files, zero private/generated files and zero user media/documents. All seven runtime/build flags were preserved.

Signed-in live verification confirmed that the earlier twelve-result response now shows six relevant external food references, excludes six own/off-topic results, and keeps its original 03:28 UTC capture time. Live source review prefilled the actual source URL/channel/date without inventing a watched-video finding. The private connector remains bound to TASTE & DARE with eight tools, verified research contract, zero writes/model calls and no paid fallback.

Fresh channel-intro Learn sync at 03:42 UTC returned all four platform snapshots without AI: available Instagram watch-time/saves remain reported, unavailable metrics remain unavailable, and advanced YouTube metrics still explicitly report the disabled service. Engage → Learn navigation worked. Historical uncertain replies stayed blocked from an unverified retry.

After the existing 15-minute cooldown elapsed, a real final research run at 03:44 UTC saved twelve food references spanning small and big creators. The visible examples concerned local street food, food games and food challenges rather than gaming/craft/fireworks. A public-view comparison for “Free Mirchi Fry with Mumbai’s Favourite Vada Pav!” displayed 1,978,821 public views against a 155,971 median from three age/duration-comparable uploads (12.7×). A small creator's 1,624,147-view candidate had twelve comparisons with a 550,007 median and correctly did not get the ≥3× outlier label. These snapshots establish neither the actual creative format nor a cause of reach. Creator-size filtering, original-source links and source-review prefill worked. No watched-video findings, claim of virality or extra paid/model calls were fabricated. Live proof: `qa-live-outlier-evidence-2026-10-30.png`.

Learn's published-video picker changed from the intro project to GREY with the project ID and displayed episode changing together. Existing project count remained twenty.

## Newly reported Edits/export issues — noted, cause unverified

The creator reports two distinct failures: music does not carry into the Instagram post, and the edited reel does not save to the phone gallery. These are not yet reproduced on the creator's phone. Do not mark either repaired, assume a licence/permission/storage cause, or change phone permissions automatically.

The current supported CreatorCrew route requires an actual final MP4/MOV/WebM file. It can be selected from a phone browser through Project → Edit → Choose final video; a PC transfer is not required. An Instagram draft is not an imported video file. If an export has no music, CreatorCrew cannot restore that missing track. Where the desired audio must be selected in Instagram, prepare copy in CreatorCrew and complete the audio and publication in the native app. Do not promise to recover library music or export rights across platforms.

Meta documents export/direct sharing: https://about.fb.com/news/2025/04/introducing-edits-streamlined-video-creation-app/ . Direct Edits help pages returned HTTP 429 during this review, so exact current licensed-audio duration rules were not independently confirmed and are not asserted here.

## External acceptance still required

- **Hosted runtime:** last observed Vercel Node v24.21.0, below the current checked baseline v24.22.1. The project already requests 24.x. Vercel controls minor/patch selection; deployment must be rechecked rather than falsely claiming a package edit changes the hosted runtime.
- **YouTube advanced analytics:** original Cloud project `creatorcrew` still reports the Analytics API disabled. No API or billing activation was performed.
- **Drive/editor:** no real Drive grant, video upload, sharing/editor flow or migration/retention cleanup accepted. No new permissions granted.
- **Automatic Stories/DMs:** disabled, worker paused, provider/account/webhook acceptance incomplete. No blind retry or unpause of old queued actions.
- **Native Pro/team:** full user-run native idea → complete plan → save → reopen and specialist-team acceptance pending. No consumer account rotation or wrapped native assistant execution.
- **Public launch operations:** fresh second-account Google sign-in, production backup/restore, load acceptance and external alert delivery are not proven by unit tests.
- **Music/export:** physical-phone Edits render/gallery and native Instagram audio acceptance remain unverified.

## First deployment checkpoint (superseded by the follow-up above)

TypeScript passed. The local production build generated all 48 entries and passed the starter runtime trace (exactly eight approved files). An initial restricted Windows build encountered an EPERM while creating a generated privacy route directory; the authorized build completed successfully with normal workspace access.

The local payload check found 359 files, exactly eight approved starter files and zero issues. Vercel's actual dry-run manifest listed 360 entries, exactly eight starter files, zero private/generated files and zero user media/documents. The existing app icon was unchanged.

Candidate deployed successfully: `dpl_GjATkcwbiZt6N14bbQywr8MiabCi`, https://creatorcrew-studio-5vk008k16-pitujames.vercel.app , created 30 October 2026 at 08:54:26 IST. Vercel's production build and runtime trace passed. All 49 staged anonymous-access/non-delivery checks passed. The exact tested candidate was promoted to https://creatorcrew-studio.vercel.app and all 49 public anonymous checks passed at 08:57 IST. Alias inspection confirmed the deployment identity.

Existing signed-in access survived the dependency upgrade. The live Publish screen shows the new exact-destination selector, and the test video and QA copy remain attached. The live readiness page exposes the two historical uncertain jobs (both in the channel-intro project, last updated 20 October), without retrying them. The newly deployed host still reports Node v24.21.0 / bundled Undici 7.29.1, so the provider runtime limitation remains unresolved.

Previous deployment retained for investigation: `dpl_8SJcBSpLZQroSgB1QLD3PHM3Z5aP`, https://creatorcrew-studio-mle079l9v-pitujames.vercel.app . It predates this authentication patch; prefer a forward fix over blindly restoring an affected dependency.

All seven build/runtime flags were supplied: automation paused; automatic Stories, requested DMs and editor sharing disabled; assistant pilot enabled for the existing channel owner; Drive media implementation enabled without a new account grant.

## Official references

- Better Auth advisories: https://github.com/advisories/GHSA-965c-763c-88jm and https://github.com/advisories/GHSA-r4xp-prcw-77qf .
- Patch release: https://github.com/better-auth/better-auth/releases/tag/v1.7.7 .
- Vercel runtime selection: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions .
- Node baseline: https://nodejs.org/en/blog/release/v24.22.1 .
