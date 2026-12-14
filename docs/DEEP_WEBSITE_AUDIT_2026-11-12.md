# CreatorCrew — Independent deep website audit

Review: 11–12 November 2026 (Asia/Kolkata).
Website: https://creatorcrew-studio.vercel.app/
Project: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW

## Verdict

The latest deployment is live and its build, type checks and offline regression suite pass. The update contains useful improvements: clearer Crew Assist wording, explicit approval gates, better metric scope labels, a mobile shooting sheet, and a working teleprompter interface.

It is **not ready for an unattended, fully trusted creator workflow**. This review found one high-priority data-trust defect and nine additional concrete workflow/reliability issues. Most importantly, the new live Audience Demand Radar presents invented comments and hardcoded request counts as actual viewer demand. That must be corrected before relying on its growth recommendations.

This was an audit, not a repair or deployment. No application source, production project, reply policy, schedule, account/security setting or release approval was changed. No model generation, public test post/reply/DM, provider sync, media upload or deletion was initiated. Existing authorized background jobs continued independently.

## 1. Current deployment and independent checks

| Check | Actual result | Meaning and limit |
|---|---|---|
| Public production alias | READY: `dpl_ET7obBW2uZ2YybK1GCh9Xnyv4nz6` | Confirmed through existing CLI deployment inspection. |
| Immutable production host | https://creatorcrew-studio-ad5eh0vky-pitujames.vercel.app | This is newer than the 10 November repair report. |
| Full offline suite | **1,418 passed, 0 failed, 6 skipped**; 205 result-file entries | All six live-model opt-ins explicitly disabled. Passing tests do not establish live creative or provider quality. |
| Typecheck | Passed | No TypeScript errors. |
| Local production build | Passed; 61/61 page-generation tasks completed | Starter trace: exactly 8 approved files. Companion trace: exactly 12 approved files. |
| Build qualification | Repeated BetterAuth default-secret configuration warnings during local page-data collection | Build exited successfully. Production secret values were not read; this is not proof production uses a default secret. The local build environment needs separate configuration attention. |
| Public anonymous smoke | **69/69 passed** | Includes page access and denied private/mutation endpoints. These are not signed-in delivery tests. The script does not include the shoot-sheet route; it was checked signed in separately. |
| Dry deployment package | **505 files; 8 exact starter sources; 0 forbidden paths; 0 user media/generated documents** | Read-only manifest inspection; no deployment/upload triggered. Website icon unchanged. |
| Browser session | TASTE & DARE signed-in workspace accessible | Original tabs were preserved; review used a separate temporary tab. |

## 2. Live user-flow coverage

Status describes the inspected flow, not every button on the page.

| Area | Status | Observed evidence |
|---|---|---|
| Home | Confusing / continuity defect | New Crew Assist card and readiness labels render. Default mission remains a test project. Explicitly selected older project is lost through normal Home navigation. |
| Ideas | Works for saved data; fresh generation not tested | 47 selected/imported projects render. Radar contains 3 saved ideas, clearly marked approximately 562 hours old and needing review. No Update/model call run. |
| Hook handoff | **Broken** | `/hooks?project=ac788802-fdc4-4c8f-98de-ae0c319acb2f` shows the current project in the sidebar, but the workbench has an empty idea and **New video** selected. |
| Discover / outliers | Works as an honest reference view; research quality not freshly tested | One matching YouTube challenge reference with an original link. Zero reviewed trends/outliers; comparison baseline unavailable. Own-history references are distinct from public evidence. References are marked over 24 hours old. |
| Plan | Works for saved plan review | Existing six-beat test plan renders with opening, shots, retention/share reasoning and explicit approval action. Approval was not clicked. |
| Phone shoot sheet | Works for current saved plan | Six timed beats render at 390×844 phone viewport. Export controls visible. Current plan correctly labelled draft. |
| Teleprompter | Works for opening/start/pause/exit; data-continuity defects remain | Shoot Mode opened, Start Scroll/Pause/Exit worked. No filmed checkmarks changed. Default-hook and hardcoded-budget issues are source-confirmed below. |
| Edit | Works for the tested blocked state | Existing unapproved-plan project says “Approve the latest plan first”; no upload allowed in that state. |
| Publish | Works for the tested missing-media state | Same project requires video upload/starting-point recovery. No public release controls used. |
| Calendar / scheduler | Works as saved-state view; real new delivery not tested | No upcoming releases. Separate comment/posting worker completions displayed at 11:58/11:59 pm IST on 11 November. An empty queue is not a failed scheduler. |
| Comments | Partly works; **misleading audience-demand feature** | Sushi project shows replies ON, three historical confirmed receipts, zero confirmations in the last 24 hours, latest check 11 November 11:44 pm IST. Fabricated 18/12 viewer-request cards appear above three actual emoji comments. |
| Learn | Works for saved observations | Selected Sushi episode displays one Instagram snapshot, average watch 6.949 seconds, saves 3, shares 5, and capture time. Missing retention remains unavailable. No new explanation/model request run. |
| Analytics / health | Improved scope clarity; timing capability incomplete | Platform-specific latest-video identity and timestamps are visible. Saved metrics are stale (>24h). Account totals are explicitly not imported. All four posting-time panels show zero comparable videos; Meta collection cannot currently satisfy required metadata. |
| Storage | Works as saved connection view; backup/retirement not executed | Saved Drive connection shows 5,120 GB capacity and 27.96 GB used, last checked 9 November. No account refresh, archive, sharing or cleanup run. |
| Login / anonymous gates | Public access checks passed | Existing signed-in session worked; a fresh Google consent/callback round trip and genuine two-user browser session were not performed. |

Temporary phone viewport was reset after testing. Original user editing/publishing tabs were not navigated or submitted.

## 3. Findings, ordered by impact

P1 = correct promptly before creators rely on the feature. P2 = concrete defect affecting normal or specified workflows. Source-only trigger cases are distinguished from actual live observations.

### F01 — P1: Audience Demand Radar fabricates viewer evidence

**Evidence:** live browser plus source.

On the real Sushi Comments page, the panel claims 18 Nashik misal requests and 12 sequel requests, with named quotations. Those are hardcoded fallbacks, not this video's comments. `CommentsOnlyHub` passes only `videoTitle`; it never supplies `rawComments`. Consequently, the production panel always uses its synthetic fallback, including on the all-videos overview.

Sources:
- C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\AudienceDemandMinerPanel.tsx:16 — optional real-data branch.
- Same file:21 — synthetic fallback; :28 and :43 — counts 18/12; :65 — unsupported background-mining claim; :96 — seeded idea link.
- C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\CommentsOnlyHub.tsx:38 — sole production invocation, no comments supplied.

**Impact:** the creator can mistake made-up demand for audience evidence and develop that false claim into a new idea. The seed says viewers requested it, but the personal-idea save path loses source provenance. Some suggested mechanics also contradict this app's own Radar quality rules. This does not demonstrate a bypass of final public-release approval.

**Required correction:** remove production fake counts/quotes; use only the selected owned video's saved comments with source IDs/platform/time; show honest empty/not-synced/no-matching-request states. A generic creative suggestion must be labelled as such. Preserve evidence through the idea handoff. Deduplicate/count requests independently of the sample quotes. Add a regression asserting no invented demand when input is empty or irrelevant.

**Related miner gaps:** the unused real miner caps sample quotes at five and uses that capped length as total request count; it also injects fixed budgets/participants and can mistake a question/negative statement for a request. Repair these before wiring it into production.

### F02 — P2: “Hook for this video” still opens an unbound new-video workspace

**Evidence:** live browser plus source.

Open Home -> Pick Idea & Hook for an existing video. The URL carries the project, and the sidebar names it, but the hook page only reads `draft`, loads the workbench without project context, and initializes a blank idea with New video selected.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\app\hooks\page.tsx:9; supporting component initialization in src\components\AIWorkbench.tsx:38.

**Impact:** repeated input, lost continuity, possible accidental new project.

**Correction:** consume/authorize the project on the destination route, load its actual context and pass the same identity through saving/handoff. Test destination behavior, not only the originating href.

### F03 — P2: Normal Home navigation forgets the selected video

**Evidence:** reproduced live plus source.

Opened `/?project=464d5e04-bb7f-4994-a40f-729768034bf3`; Home correctly showed SELECTED VIDEO and the named six-beat test plan. Clicking Home then navigated to `/` and switched the banner to “Testing direct edit title.”

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\AppShell.tsx:42. Home links explicitly drop project context. Home's explicit selection exists only in the query, while fallback is an in-progress/latest-update heuristic.

**Correction:** retain the selected owned project consistently across Home/sidebar/library and channel selection. Test actual normal navigation and background updates, not only direct query resolution.

### F04 — P2: Home readiness does not use the same rules as Plan/Edit

**Evidence:** source-confirmed trigger cases; no production plan modified to manufacture them.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\data\home-query.ts:129–146.

- Supported `creator_plan` is excluded, so a real creator plan can be labelled Not started.
- Plan selection uses `.limit(1)` without latest-revision ordering, so an older unapproved revision can be chosen after a newer approved one.
- Any `final_video` sets Video: Ready without checking whether it matches the current approved story; Edit performs that check.

**Correction:** reuse canonical latest valid plan, approval and media-binding logic. Test creator-plan, revision and stale-media cases.

### F05 — P2: Teleprompter can replace the chosen opening and invent a budget

**Evidence:** default-hook issue source-confirmed; hardcoded budget observed live.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\TeleprompterShootMode.tsx:37, :42 and :192.

The normal sheet uses the saved selected hook; Shoot Mode always initializes Take 1. If option 2/3 was selected, it starts with the wrong opening. The metadata also prints “₹500 Street Food Rule” for every plan/channel, even with another budget or no challenge.

**Correction:** start with the saved selected opening; label alternate takes separately; derive confirmed budget/rules from the selected plan or omit them. The inspected live test plan happened to use the first hook, so that conditional wrong-hook result was not induced in production.

### F06 — P2: Filmed progress survives plan changes incorrectly

**Evidence:** source-confirmed revision trigger.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\ShootSheet.tsx:14, :21, :29.

Checkmarks are keyed only by project ID and beat index. After replacing/revising a plan, new beats inherit old checkmarks; reducing six beats to four can retain a 6/4 count.

**Correction:** bind progress to plan revision/content or stable beat IDs; count only current beats. Do not silently mark revised scenes filmed. Test revision and shorter-plan cases.

### F07 — P2: Browser refresh completion/backoff is still not actually tracked

**Evidence:** source and installed framework contract.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\lib\use-activity-freshness.ts:178. The actual callback is `() => router.refresh()`. Installed Next declares `refresh(): void` at node_modules\next\dist\shared\lib\app-router-context.shared-runtime.d.ts:33.

Therefore actual UI execution takes the synchronous 800ms-unlock branch, not the Promise-completion/rejection branch used by injected-Promise tests. A slow server refresh can still be in progress after the lock clears; its asynchronous failure cannot reach that rejection handler.

**Correction:** use supported framework pending/completion handling or a bounded read model with real request completion. Verify slow/error/browser state behavior. Hidden-tab/focused-input gating and timer cleanup are genuine improvements and should be retained.

### F08 — P2: Review-only comments can starve later eligible auto replies

**Evidence:** source-confirmed reproducible fixture; no public test comments or sends.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\automation\runner.ts:138–140, :169, :183. YouTube fetch is newest-first in src\integrations\engagement.ts:42.

Fixture: an enabled no-AI thank-you policy below the daily cap; 11 unanswered viewer comments. The newest ten are ordinary questions; the eleventh is “Mast video!”. The runner stops collecting at ten before deterministic classification. The questions generate no decisions, but their held disposition is not persisted. Next check selects the same ten again; the eligible positive comment never progresses.

**Correction:** filter/classify deterministic eligibility before the decision budget, or persist review disposition and make bounded progress through the fetched batch. Test two consecutive runs; questions must remain unsent while the eligible item can advance. Preserve caps, atomic claims and uncertainty holds.

### F09 — P2: Scheduled completion omits previously approved website-copy cleanup

**Evidence:** source-confirmed conditional path.

Source: C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\automation\scheduled-releases.ts:58. Existing guarded policy is in src\data\drive-archive.ts:109.

For a verified matching Drive archive with owner-approved `retireAfterPublish=true`, a release completed exclusively through `scheduled_release_v1` does not invoke the cleanup hook after durable confirmations. Direct publishing/older runner have that hook. The duplicate website video can remain even after all intended destinations finish.

**Correction:** invoke the existing guarded retirement check after durable scheduler confirmation; isolate cleanup failure from successful social publication. Test final destination versus partial/uncertain delivery. Never delete the master or retire media before all existing safeguards pass.

### F10 — P2: Meta posting-time eligibility requires metadata the sync does not save

**Evidence:** source plus isolated in-memory reproduction.

Sources:
- C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\domain\channel-intelligence.ts:63–65 requires views, durationSeconds and verticalVideo.
- src\integrations\engagement.ts:176, :184, :192: Instagram/Threads lack duration/orientation; Facebook currently returns only likes/comments.
- src\app\actions\insights.ts:228–234 saves fetched fields without enrichment.
- src\data\channel-intelligence.ts:16–25 passes raw metrics with no media metadata join.

An isolated set of 12 comparable Instagram videos yields a timing experiment with metadata; removing only the missing duration/orientation yields insufficient / 0 comparable. Simply collecting more videos through the current Meta sync cannot resolve this.

**Correction:** enrich only from reliable matching owned-media metadata where available, or display the specific uncollected-data limitation. Do not say only “Need 12 videos.” Do not invent an online-audience heatmap or a proven best posting time.

## 4. Improvements worth keeping

- Crew Assist / Prepared for Your Approval is more accurate than the old blanket Autopilot promise.
- Published-project Engage/Learn links now include project IDs.
- Explicit owned project query resolution and real-loader ownership integration tests exist.
- Plan approval and missing-media recovery gates were visible in the live test.
- Historical receipts, last checks and rules ON are distinguished.
- The scheduler has separate worker timestamps and an honest empty queue.
- Analytics selects a video before its metrics and separates account totals.
- Missing/stale/insufficient values stay unavailable/unknown instead of fake zero or automatic red.
- Discover now prioritizes a real challenge-format reference, separates place reviews, labels stale/metadata-only evidence and keeps original links.
- Existing source contains scoped grants, atomic reply/publication claims, exact release bindings, uncertain-delivery holds, reply caps and Drive integrity checks. This is source evidence, not a fresh live delivery test.
- Meta/Gemini are disabled/WIP in the hook workbench. They are not a verified direct subscription service inside CreatorCrew.

## 5. Remaining UX friction

- Home repeats seven workflow links plus five workspaces, adding visual/decision load.
- Test and imported projects remain mixed into everyday project/idea pickers. This review did not delete or reorganize user data.
- Discover still presents large Meta/Gemini research entry cards without an immediate WIP label, while the hook workbench disables them. Make availability messaging consistent.
- Old ideas/research are honestly labelled but are not useful fresh recommendations until genuinely refreshed/reviewed.
- The seven-step navigation grouping is not an automatically executing agent pipeline.

## 6. Required repair order

1. Remove fabricated audience evidence and its attributed-idea fallback; preserve real comment provenance and honest empty states.
2. Fix selected-project and selected-hook continuity, including Home and readiness.
3. Fix reply candidate starvation and real refresh lifecycle tracking.
4. Correct revision-bound shoot progress and scheduled cleanup.
5. Enrich/explain analytics timing inputs; simplify repeated navigation and availability copy.
6. Run meaningful regressions, preview acceptance and the next real approved release. Only then reassess production sign-off.

## 7. Not tested / not claimed

- Fresh live AI idea/hook/plan quality, paid research or Pro generation: not run under the no-spend boundary.
- New public post, future scheduled delivery, ordinary public auto reply, Story or DM: not triggered as a test.
- A new Drive backup, editor share, website-video deletion or end-to-end archive restore: not executed.
- New OAuth/sign-in/consent/security configuration, real two-user production browser acceptance, load/restore/disaster-recovery testing: not performed.
- Actual clipboard/text/PDF exports: controls rendered; no download outside the project or print/save action used.
- Current provider-wide capability, entitlement or pricing assertions: not inferred from saved connection badges.
- Every button and every historical project: not claimed tested. The representative signed-in flows and the separate offline/public gates above define coverage.

## 8. Evidence files

Within C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\:
- .qa-temp\deep-audit-2026-11-11\offline-tests.json
- .qa-temp\deep-audit-2026-11-11\public-smoke.json
- .qa-temp\deep-audit-2026-11-11\build.log
- .qa-temp\deep-audit-2026-11-11\production-inspect.json
- .qa-temp\deep-audit-2026-11-11\verification-summary.json

No application source or live configuration was repaired/deployed in this audit. This report is the prioritized handoff for that next task.
