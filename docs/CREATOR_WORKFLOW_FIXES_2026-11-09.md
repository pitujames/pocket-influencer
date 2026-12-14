# CreatorCrew — creator workflow repairs, 9 November 2026

**Superseded by CREATOR_WORKFLOW_REPORT_2026-11-10.md.** The later release repairs Unicode-safe source persistence, selected-video sync receipts and full platform coverage counts. The original results below are retained as dated history.

Status: **Live.** The public alias was inspected and resolves to the verified final deployment below. This release fixes the listed flows; it is not whole-site public-launch sign-off.

## Scope completed in source

### Choose an assistant before starting

Meta AI, Gemini and My API appear first. Companion availability means only that this browser can transfer a brief/selected answer; it is not a verified subscription, account sign-in or completed generation. Each choice has a dedicated setup guide. API setup never activates saved keys, switches modes or starts a charge automatically.

The guide returns to the same task. Unfinished input and answers are temporarily retained in this browser for 24 hours; recovery checks channel, task, draft ID and exact saved revision. Cost approval is never recovered. A new/different draft does not inherit an old answer.

### Useful idea cards and a next batch

Numbered directions become cards with the supplied hook, payoff, filming, channel fit and actual direct source links. No source supplied means an original suggestion, not verified trend evidence. Both API and assistant answers expose supported original-post links. Selecting one card sends that exact direction to the next project step while retaining the full saved answer.

More ideas / More research directions preserves the earlier answer and selected filters, creates a new brief and includes prior titles/source links as exclusions. It makes no model call. Each API generation still needs fresh approval. Ownership, same-input continuation and idempotency are checked on the server; exact normalized repeated titles cannot be selected for handoff. Conceptual similarity beyond exact titles remains a creative review, not a guaranteed semantic deduplication service. A series is bounded to ten batches; earlier answers remain readable.

### Correct niche and honest source coverage

People-led food-show DNA now prioritizes participant challenges, games, dares, reactions and bill stakes. YouTube queries seek local challenge references and broader language/format references. Generic food/place reviews are retained separately as optional background rather than filling the primary challenge list. Six saved references are shown initially; More saved references reveals the next six without a provider request.

Metadata establishes a format candidate only. Titles, views and dates do not prove footage content, humour, retention or why a video reached its audience. Existing outlier baseline/age/duration cautions remain.

Source coverage counts actual links by platform. A YouTube-only answer stays YouTube-only. It does not claim Instagram/Facebook research succeeded because a publishing account is connected.

Discover has an explicit, bounded connected-reference check: existing Instagram/Facebook history and available Threads search; maximum nine source requests, fifteen-minute cooldown, no AI, X credits, account grants or public action. Own-account history is labelled separately from public competitor references. Newly collected history stays on Discover and is **not automatically inserted into AI prompts**. Automatic approval review rejected that additional provider export; the safer dashboard-only path is implemented and tested.

### Analytics now identifies the video and scope

The app first selects the latest imported public video, then its matching saved snapshot. A fresh sync of an older video cannot replace it. Missing metrics stay unavailable. Cards identify the selected video, title/link, publication/capture time and cumulative video-snapshot scope.

Imported-video inventory deduplicates saved external post IDs and is explicitly an app inventory, not proof of the entire native channel. Account-wide totals and a native reporting-date range are **not imported**. The Instagram 19,281 account-level screenshot therefore is not falsely equated with one reel's 466 saved views. Likewise, no claim is made that a historical 174-view snapshot equals the newer YouTube Short's live 1.3K.

## Verification

- Final full offline suite: **1,316 passed, zero failed, six live/model tests intentionally skipped**. No test was disabled to make this release pass.
- Final TypeScript check passed. Local production build passed; final Vercel build acceptance is recorded with the deployment below.
- Additional final focused checks: 54 passes, then 23 final parser/recovery/source/render checks after live testing exposed the optional-empty-form and provider-response-boundary cases.
- Final deployment manifest: 473 files, zero forbidden/private files, zero user media/generated documents.
- Runtime packages: exactly eight approved starter files and twelve approved Companion files. No extension update or new extension permission is required for these website changes.
- Local fictional UI: desktop and 390 × 844 mobile layout reviewed; provider ordering, independent cards and three-step setup guidance observed. No real model or production project was used in that preview. The temporary local server was stopped.
- Preview and production candidate each passed all 68 anonymous checks.
- Final preview: `dpl_EM5bgw5eAng8Xobw7NJATqvacHhB`, https://creatorcrew-studio-iggxohi2z-pitujames.vercel.app, Ready, **68/68 anonymous route/access checks**.
- Preview Google initiation returned 404 and is not a successful login test; the production-configured candidate and public initiation must be checked separately. The production-configured candidate subsequently passed identity-only initiation (email/profile/openid, PKCE/state, no inherited grants, correct callback). No Google sign-in or security screen was automated.

Evidence is retained under `.qa-temp/creator-workflow-fixes-2026-11-09/`. It contains sanitized deployment/check summaries, not credentials, media or database exports.

## Release and rollback

Active production deployment: `dpl_99E7G32sC4JjqEwZr2ecdSB2EQQf`, https://creatorcrew-studio-67mqgvrrg-pitujames.vercel.app. Public alias https://creatorcrew-studio.vercel.app was independently inspected: exact deployment ID matched; Ready. Final public smoke: **68/68**; final public Google initiation: passed identity-only scopes, state/PKCE, callback and no inherited grants.

Retained rollback: `dpl_7eRUAm6bYezRvv7oTamEcLMVpZqh`, https://creatorcrew-studio-atm4aqv3i-pitujames.vercel.app. It preserves the Google login repair and five-workspace navigation but predates these repairs. No schema migration was introduced.

Automation flags are preserved: comments-only mode; existing comments and scheduled-post workers retained; Story, requested DM, comment-thanks and editor-sharing switches remain off. No legacy queue was activated. A rollback is not cancellation of an existing provider schedule and must never replay deliveries.

## Practical limits and unrelated held gates

- No fresh paid/live AI generation was run. Actual creative quality and the full user-operated Pro → selected answer → complete plan generation acceptance are not certified by offline fixtures.
- No universal free Instagram/Facebook competitor-video search is available through these own-account history reads. Missing research remains visible; original links and supported user-operated assistant research can supply evidence.
- Current native account-wide analytics reconciliation remains separate from the corrected video snapshot display.
- Fresh real timed publication, private Drive media upload/archive retrieval, physical mobile/export/music, independent user isolation/backup restore/load/alerts and actual Story/eligible DM delivery retain their earlier acceptance gates. They were not exercised by this UI/data release.
- No purchases, additional credits, public posts/replies/DMs, private-media changes, account permission changes or secret reads were performed for this release.

## Signed-in acceptance observations

- TASTE & DARE provider choices appear first, with My API configuration metadata and an honest Chrome/Companion setup requirement in this in-app browser. No subscription badge was inferred.
- Selected the existing **CREATORCREW TEST — Full Journey** project, typed a clearly named temporary request, opened Meta AI setup and returned. The selected project, assistant and text were preserved. Test-only form text was cleared afterwards. A later empty-optional-input case was repaired, regression-tested and then observed live: an empty idea returned with Meta AI still selected and Thane/short-video filters retained.
- Saved two explicitly fictional challenge directions without a model call. Parent private draft: `a6aa550a-42ae-4009-8054-a743295f0eac`. More ideas created child `0dbd2260-8252-4d3a-8af1-e14939991e7c`; the UI showed **New batch brief ready** and an Earlier batches link containing both prior titles. Reopening the parent restored both cards. Selecting one left the other intact. No Develop/handoff, project edit or public action was performed. The original three saved workbench records remained; only two clearly named private acceptance records were added. Project count stayed 45.
- Connections showed the exact imported YouTube Foodie Mood video with its saved 10.8K view snapshot captured 4 November, rather than substituting a fresh capture of an older video. Latest imported Instagram metrics were Unavailable instead of showing a different video's 466. Native account totals remained explicitly Not imported. Existing comment and posting workers showed recent completions; their configuration was unchanged.
- A fresh, free **Find videos from my DNA** request saved four public YouTube references. Main results contained one metadata-based game/food candidate; three generic food/place references were separate. The direct original link, creator size, posted date and missing outlier baseline were visible. This is not a footage review or an independently verified trend.
- The first bounded connected Meta reference check returned a failure. It was not labelled successful. The repair now enforces twelve returned rows per source even when a provider ignores its requested limit, and stores only a safe failure stage, never raw provider errors or tokens. A source acceptance recheck is subject to the existing fifteen-minute cooldown; no tight retry loop or new account permission is allowed.
