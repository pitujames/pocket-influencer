# CreatorCrew creative workflow — 10 November 2026 IST

Status: deployed to public production and verified; preview/candidate/public deployment evidence is recorded below. This report does not certify whole-site public-launch readiness.

## What the creator gets

- Ideas explain the actual game/progression, escalating turns, payoff and a useful reason to share when those fields are supplied. Existing original-video links, platform coverage, saved batches and Channel DNA controls remain.
- Hook Showdown compares three genuinely different openings in two rounds. Each card includes the spoken line, first frame, reason and tradeoff. The winner becomes one clear card; the original answer stays saved. Creators can also choose directly or change their choice.
- The chosen spoken line and camera direction travel into a complete private plan. An opening outline cannot be mistaken for an approved full shooting plan.
- Immediate and reopened saved handoffs now share the same next-step rule: idea/research direction → hook comparison → full plan → plan review. Older saved navigation addresses are interpreted correctly by the current UI without rewriting their original answers.
- Full-plan review has three tabs: Opening & story, Shoot & edit, Release & checks. Timed beats, the earned payoff, retention reasoning, practical camera directions, edit cues, natural platform copy and audience participation belong to the same episode.
- Newly created full plans need those practical sections and a continuous timeline before approval. A mismatched first spoken beat gives an actionable correction. Old plans without the new phase marker retain their existing approval behavior.
- The approved plan reaches the Edit checklist. Explicit future publishing-copy generation receives only its approved opening/payoff/posting directions as editorial suggestions; they do not prove footage, facts, music rights or approve public delivery.
- Shared strategy/hook/director/story/platform review instructions make the product roles check one coherent promise. These are instructions within the existing request, not model training or evidence of independently running agents.

The comparison is human creative judgement. It is not an audience A/B experiment, an algorithm-weight calculation, a viral score or a reach guarantee. No new model call is required to compare returned hooks.

## Verification actually performed

- Final complete offline suite: **1,333 passed, six intentional live/model skips, zero failures**, 188 test files including skipped files, recorded in `final-offline-tests.json`. The saved-draft correction also passed 28 targeted checks; the final navigation/rate-limit subset passed 49.
- TypeScript and production build passed. The final local build used synthetic build-only login configuration and an unreachable local test database; no real secret was read. Runtime package traces still contain exactly eight starter and twelve Companion runtime files.
- Deployment dry manifest: 479 application/package files; zero forbidden/private files and zero user media/generated documents. Existing approved icons unchanged.
- Database-backed acceptance: missing/invalid hook choice rejected; selected C persisted; original three-option answer preserved; selected line only handed to the team; opening-only approval rejected; full plan inherited the same line; incomplete posting section rejected; complete plan approved and read back in Edit. No model/decryption call or publication occurred in that acceptance.
- Browser review used explicitly fictional local data. Desktop: two rounds, correct winner, direct choice, change/restart, factual-review reset and collapsed raw answer. Plan: all three tabs, camera/edit/release content and actionable mismatch feedback. Mobile: 390×844 override, stacked cards and readable plan tabs; no horizontal overflow (375 CSS pixels usable width). Override reset afterward. Legacy saved Hook Builder: starting a new comparison blocks copying/saving/using the old choice; after a winner, copying resumes and the new choice explicitly requires saving again. These two states were observed through the UI.
- Browser screenshots were displayed during review; the browser runtime did not allow writing screenshot files. No nonexistent screenshot artifact is claimed.

Evidence: `.qa-temp/creative-studio-2026-11-10/`. Offline integration tests use PGlite and synthetic fixtures, not the production database or a live assistant response.

One repeated full run exposed a test crossing the real wall-clock minute during a 60-request burst. Its initial failure report was retained. The test now holds only `Date.now` fixed for that burst and additionally proves access resets in the next minute. Its 429 assertion is retained. Production rate-limiting code and configuration were not changed.

## Deployment verification

Public production: **dpl_5ZrasWksTmyRkvfWFkzX4NSxyXJN**, https://creatorcrew-studio-kc88hif36-pitujames.vercel.app. The public alias https://creatorcrew-studio.vercel.app resolves to this exact Ready deployment after promotion.

- Final preview: **dpl_3P622VUmudqToB1mkhcJCzkAnRDn**, https://creatorcrew-studio-akdfc7nbx-pitujames.vercel.app — Ready; 68/68 app-anonymous checks through existing Vercel access.
- Final production candidate: **dpl_5ZrasWksTmyRkvfWFkzX4NSxyXJN** — Ready; 68/68 protected-deployment checks before promotion.
- Public alias after promotion: **68/68** anonymous checks passed at 2026-11-09T20:37:32Z (10 November, 02:07 IST). Local development fixtures return 404 in production; unauthenticated delivery/draft/private-media actions remain rejected.
- Candidate and public Google sign-in initiation: 200; identity-only email/profile/openid, correct existing callback, state and PKCE, no inherited grants. No Google consent, credential or permission was changed.
- Actual signed-in public browser read: TASTE & DARE, 45 projects, six saved AI-work entries, the new “I have an idea” introduction and same selected-channel navigation loaded successfully. The in-app browser correctly reported Chrome Companion setup is needed here; the separate Chrome installation was not reconfigured or tested. An existing API configuration was displayed but never activated or called. No new production draft or answer was created by this read check.

Earlier preview/candidate evidence is retained in the QA folder with `initial-` / `saved-guard-` prefixes. Those intermediate candidates were not promoted to the public alias. The final release includes the saved-choice and reopened-handoff corrections.

Current runtime flags preserve the previous comments-only worker mode. Story publishing, requested DMs, comment-thanks and editor sharing remain disabled; assistant pilot, Drive-media and scheduled-post flags retain their prior values. No worker was unpaused or new feature permission granted by this work.

## Boundaries and remaining acceptance

No paid/model/research invocation, public post, reply, Story or DM was made. No account permission, security setting, media, existing production project or Channel DNA was changed. Existing worker mode and feature flags are preserved. There is no schema migration or extension permission update.

Fresh real Meta AI/Gemini/API creative-output quality has **not** been tested in this work because paid/live generation was excluded. Existing saved answers do not acquire absent camera/retention/posting content by changing a label; a new response or deliberate creator edit supplies it. Legacy plain answers remain readable, and new full-plan completeness is explicitly checked.

Broader gates in OPERATIONS_AND_HELD_GATES_2026-11-08.md remain separate, including actual new timed delivery, native account-wide analytics totals, Drive/editor acceptance, independent two-user isolation, physical mobile/export/audio, backup/restore, alerts and load/recovery. This feature release is not A-to-Z production sign-off.

Rollback target for this creative release: **dpl_CYcEbY2GNx6TfxUX8P811ZZo15kV**, https://creatorcrew-studio-k090a29o3-pitujames.vercel.app. It preserves the previous verified workflow, analytics-scope and reference-count fixes. On rollback preserve original receipts and queues; never republish or replay jobs.
