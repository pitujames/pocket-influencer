# Creator Flow deployment: independent review

Reviewed: 10 November 2026, approximately 18:03 IST.
Scope: read-only source/deployment review and offline verification. No product source changes, deployments, provider syncs, model generation, schedules or public messages were initiated in this review.

## Independently confirmed

- The public alias resolves to production deployment `dpl_GBWa8mioxsCji4RzWxYyCY13kdab`, READY, immutable host `creatorcrew-studio-ob1f5b9y0-pitujames.vercel.app`.
- `npm run typecheck` passes.
- The full offline suite was rerun with all six live-model opt-ins explicitly disabled: 1,397 passed, zero failed, six skipped. The JSON includes 202 result entries, including the skipped suites; this is consistent with 196 non-skipped files.
- The two creator-flow tests, three freshness-controller tests and seven real-loader/PGlite ownership tests pass.
- The current public deployment smoke script passes 69/69 anonymous checks. These are access/render/rejection checks, not authenticated provider-delivery acceptance. This script does not include `/plan/call-sheet`; the older 70-check script did.
- The current dry upload manifest has 502 files, exactly eight approved starter files, zero forbidden paths, zero user media/generated documents, and the unchanged approved application icon.
- The signed-in live home renders the new Creator Flow card, project banner, seven step links and original five workspaces.
- Real-loader plan ownership coverage now exists in `tests/plan-ownership.integration.test.ts`, using an isolated database and synthetic user identities. It is stronger than the earlier page-only mocks; it is not a real two-browser-session production test.

## Material gaps

### 1. Autopilot wording promises more than the new change establishes

`src/components/HomeHub.tsx` renders navigation links. The new card does not itself enqueue packaging, create a schedule, opt a video into replies, trigger analytics or advance a project through those tasks.

The two `tests/creator-flow-sync.test.ts` cases render static markup and assert headings/links. They do not execute an end-to-end synchronized agent workflow.

Existing background workers and saved-learning context remain separate capabilities. They should not be described as newly automatic solely because links were grouped under “Agents Handle The Rest.” Keep explicit release/reply approvals and readiness checks. Either implement a genuine approved workflow with evidence or change the default wording to describe the real assisted steps.

### 2. Current-project selection is a latest-update heuristic

`src/data/home-query.ts` orders the owned channel's projects by `updatedAt` descending and takes one. This is not a persisted creator-selected active project.

The live banner showed `Testing direct edit title`, stage Edit. A test/project touched recently can therefore replace the creator's intended current video. The project library uses a different heuristic (`plan`/`edit`/`publish` first), so the two surfaces can disagree.

Use an explicit active-project selection or clearly label the current behavior “Recently updated.” Preserve ownership and cross-channel isolation.

### 3. Some steps drop or ignore project context

- Home's Pick Idea & Hook link includes `?project=...`, but `src/app/ideas/page.tsx` only reads `new`; the supplied project is ignored.
- Step 6 links to `/engage` without a project. `loadInsights` rejects missing project IDs, so this opens the project-picker/empty experience rather than continuing the chosen video. The separate Comments quick link does include the project.
- Step 7 opens channel analytics; that is useful channel reporting, but it is not the same as continuing this video's Learn workflow.
- Shoot Sheet is offered for any current stage without checking for an existing saved plan. Provide a useful route to create/review the plan when absent.

Add meaningful route/handoff coverage. Static assertions that a label exists do not verify the chosen video survives navigation.

### 4. Freshness reliability is only partly covered

The 25-second refresh hook now exists and skips refresh while hidden. However, the controller releases its lock after a fixed 1.2 seconds; it does not track completion of a server refresh. It has no escalating failure backoff, and its delayed unlock timer is not cleared by `destroy`.

Current tests cover intervals, visibility and rapid calls, not slow refresh completion, failures/backoff, unsaved-text preservation, navigation cleanup or actual DOM updates after background records change. The `safeUseRouter` fallback can make static rendering pass without proving the hook runs under a real router.

Do not claim robust in-flight deduplication or fully verified browser-state preservation from these tests alone. Use the installed Next/React supported approach and meaningful browser/integration acceptance.

## Not independently verified in this review

- A newly scheduled real provider publication or a new public automatic reply.
- Actual worker health/permissions for all enabled videos.
- A fresh generated Idea -> Hook -> Plan -> Publish -> Learn journey.
- Actual Text/clipboard/PDF exports in this deployment.
- The precise 61-page local build claim (cloud deployment READY was verified; the build was not rerun here).
- Current Threads permission/search availability or the report's “officially beta/restricted” explanation. The app contains a keyword-search adapter and mocked tests; current provider eligibility needs evidence.
- Current health of the supplied rollback target; it was not changed or promoted.

## Evidence

- `.qa-temp/creator-flow-2026-11-10/independent-review-inspect.json`
- `.qa-temp/creator-flow-2026-11-10/independent-offline-tests.json`
- `.qa-temp/creator-flow-2026-11-10/independent-public-smoke.json`
- Dry manifest summary returned by `scripts/check-deployment-upload.mjs` in this review: 502 / 8 / 0 forbidden / 0 user media.
- Read-only signed-in browser observation of the live home; no source/deployment change was made to obtain it.

## Conclusion

The deployment and reported offline counts are genuine. The home navigation update is live. The report overstates the new UI as a synchronized autonomous workflow; project continuity and refresh reliability still need the focused work above. This review is not a whole-site production-ready sign-off.
