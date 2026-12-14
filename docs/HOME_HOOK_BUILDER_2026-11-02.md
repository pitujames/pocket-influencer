# Home and Hook Builder — 2 November 2026

## User requests and resulting journey

The signed-in home has exactly four main choices, in the user's order:

1. **I need an idea** → `/ideas`.
2. **I have an idea** → `/hooks` (the newly requested Hook Builder).
3. **Best outliers in my niche** → `/discover#outlier-heading`.
4. **I need to post** → `/edit?mode=direct`.

Below these are only three setup cards: **Channel DNA**, **Your AI**, **Platforms**, with the actual saved connection count. Removed the competing current-project/progress banner from the main home content; project continuation remains in existing navigation. The public signed-out landing is preserved. Removed unused home project/AI queries.

The outlier link opens the existing outlier section, with a sticky-header scroll offset. This is navigation, not a new claim that its references are fresh or proven best performers.

## Hook Builder

Idea + optional confirmed facts + duration + solo/filmer preference + the owner's Channel DNA produce a private draft containing:

- One recommended short spoken hook and two alternative wordings of the same promise.
- The viewer question, recommendation reasoning and payoff owed.
- First-shot action, camera angle, phone placement, movement, optional on-screen text and exactly three executable opening steps.
- Four to seven continuous timed story beats with spoken line, shot and cut cue; explicit payoff and footage checklist.
- Unknown facts to confirm, without invented venue, prices, ratings or winners.

The creator can edit the spoken line and opening directions, select another wording, save/reopen private drafts, copy a readable shooting brief, and create one new Plan project from the saved hook. The selected line updates the first story beat. Editing idea/facts/duration invalidates the old output. The structured source is stored with the idea brief; the full human-readable filming brief reaches the existing Plan/crew context. Old projects are not modified. Skipping generation preserves supplied facts, duration and filming preference in the new idea project.

### Supported generation paths

- **Own Pro mode:** copy a prepared task containing the idea, DNA and bounded JSON contract; the human runs it in their own supported assistant and imports its result for review/save. The website does not invoke or wrap consumer Pro, rotate accounts or activate API fallback. No new MCP scope or connector grant was added.
- **Existing BYO API mode:** one explicitly approved model request, no research and no automatic retries. The action is blocked in subscription mode before key decryption or provider calls. No default model/account was hard-coded. An interrupted/failed request requires an explicit new-attempt action after checking saved work.

The model's recommendation reasons are editorial reasoning, not measured retention, a virality score or a reach guarantee. Numeric price/rating guards and timeline checks do not prove every factual claim; the creator still reviews the draft. No real AI output quality claim is made without a live acceptance run.

## Ownership, state and reliability

- Current authenticated owner/channel and DNA revision bind saves and Plan handoff.
- Foreign drafts remain inaccessible. Changed source ideas and stale DNA cannot silently reuse a draft.
- Save retries and completed generation retries are idempotent. API generation has the existing shared lease and a durable request claim; no duplicate provider call on a completed retry.
- Existing jobs/artifacts provide storage; no database migration, new credential or security-setting change.
- No generation, research, public posting, Story, reply, DM, Drive sharing, account change or production project creation was performed during implementation.
- Original social automation pauses and feature flags are preserved. The previously reported comment automation/browser-origin approval blocker is unrelated and remains unresolved.

## Verification actually performed

- **985 offline tests passed**, 147 passing files; six live suites skipped. Final run used two workers and a 30-second database setup allowance. An earlier simultaneous build/test run hit an unrelated PGlite startup timeout; no product assertion was waived.
- Production build/typecheck passed; 49 routes generated.
- Starter runtime trace: exactly eight approved starter files, no private/workspace/native legacy files.
- Upload dry-run: 369 source files, exact eight starter files, zero forbidden paths or user/generated media; existing app icon unchanged.
- Real local browser QA used fictional data only: desktop home, 390px phone layout with no horizontal overflow, alternative-hook/first-beat linkage, Pro-result JSON import/preview, and stale output clearing after a duration change. Saving/provider calls disabled in the preview. Isolated real-database tests exercised save/reopen, retry, two-owner isolation, stale DNA, Plan handoff, skipped-generation facts and blocked native-mode API calls.
- Provider generation tests use mocks; no money or live model/research quota consumed.

Proof images under `.qa-temp/home-hooks-2026-11-02/`: `home-desktop.png`, `home-mobile.png`, `hook-overview.png`, `hook-desktop.png`, `hook-mobile.png`. These show fictional previews, not generated work for the user's channel.

## Deployment checkpoint

Candidate ready: `dpl_QzmBPp28EPXkEcrESL1XXuCcQEsM`, https://creatorcrew-studio-9ci4htiss-pitujames.vercel.app.

Candidate/public smoke and promotion evidence appears below. Rollback retained: `dpl_D5wgyZfaK6CMrt7FLtqAwfXb3bx5`, https://creatorcrew-studio-hhcdbhijk-pitujames.vercel.app.

### Final deployment — 2 November, 01:34 IST

- Candidate **50/50** anonymous boundary/page checks passed.
- Promoted exactly `dpl_QzmBPp28EPXkEcrESL1XXuCcQEsM` to the main website.
- Public alias https://creatorcrew-studio.vercel.app passed **50/50** public anonymous checks, including `/hooks`.
- Final local build/typecheck, exact starter trace, upload manifest and **985 offline tests** passed. Six live tests remained skipped.
- The local fictional preview server was stopped after visual QA, then restarted with the real database disabled; its local HTTP check returned 200. Reopening the existing browser preview was blocked by its internal connection-error-page URL policy, so no further browser recovery was attempted. Screenshot proofs from completed QA remain in the workspace; no real project or channel state was used for those previews.
- New home and Hook Builder are deployed. Own Pro remains an explicit prepared-task/import path, not an embedded subscription model call. Fresh live model quality and signed-in production acceptance are still unverified; they are not hidden by the successful deployment checks.

## Acceptance limits

Fresh live Pro/API generation and empirical hook quality have not been tested. Signed-in production browser acceptance has not been performed because the prior authenticated-origin access approval remains pending. This report is feature/deployment evidence, not whole-site production-readiness sign-off. No pricing/business model or research/outlier data was fabricated or newly activated.
