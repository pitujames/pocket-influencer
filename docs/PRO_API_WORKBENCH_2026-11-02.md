# Copy to Pro → paste → compare → choose → private team handoff

## Requested change

The creator requested a simple manual Pro path for all creative stages, an optional API answer for comparison, and the chosen answer handed to the existing team. They explicitly asked that future status/naming not imply capabilities which have not been verified.

## Implemented behavior

- `/settings/assistant` is now a readable Pro & API workbench, with tasks for Ideas, Hook & story, Full plan, Titles & SEO, Reply drafts, Learn, and Trends & outliers.
- The main button is **Copy prompt for your Pro**. It saves the channel-owned brief and copies instructions; it does not log in to or invoke a Pro model. Plain readable answers can be pasted back; no JSON, local starter kit or connector is required for this path.
- `/hooks` opens the same workflow on Hook & story. Earlier structured hook drafts remain readable through their saved links.
- API answers can be pasted, or generated explicitly with an already active, verified configured API. One request, no research, no automatic retry/fallback; request claims prevent duplicate completed/uncertain retries. API generation is blocked before decryption/provider invocation while assistant/subscription mode is active. No old key is activated. Provider billing/free allowance is not inferred from a Pro badge.
- The Pro and generated API paths use the exact same saved prompt/context. Pasted-source/model provenance is not independently verified. The creator confirms that pasted answers used the same brief.
- Local comparison shows required-section coverage and specific warnings (unsupported guarantees, new amounts, impractical solo-camera suggestions, unconfirmed messaging promises). It does **not** rank creative quality, predict reach or invent viral scores. Ties and single-answer cases are explicit.
- An optional **Copy comparison prompt for your Pro** asks that assistant for a deeper, example-backed critique of both answers. Its pasted critique is optional decision advice, not independently verified quality. The creator selects the exact answer after factual review.
- Both answers and optional decision notes can be saved/reopened. Changed brief/context, DNA revisions, foreign owners and concurrent edits are checked. Pasting the copied prompt back as an answer produces a useful correction.
- **Give chosen answer to my team** saves that exact answer as an **unapproved private `ai_team_brief`**, linked to one existing/new project. The unchosen answer stays in its saved comparison. Retrying the same handoff does not create duplicate projects/artifacts. New creative briefs are blocked after delivery starts; reply/learning briefs do not mutate published releases.
- Current-DNA selected input is consumed by subsequent plan, packaging and specialist-team prompts, reply drafting, prepared Pro project context, and Learn-to-next-idea memory. Project pages expose the selected brief and a comparison link. Saving it does **not** itself start agents/models, generate a structured master plan, approve content, update measured metrics, publish, send a reply, or change DNA.
- Old native connector setup is separated at `/settings/assistant/advanced`; existing private connections and grants remain unchanged. Common navigation now says **Pro & API**, not Connect Your Pro.

## Verification actually completed

- Full offline suite: **1001 passed**, 150 passing files; six live suites skipped.
- New real isolated PGlite acceptance tests cover save/reopen, exact selected handoff and retry, project/DNA staleness, cross-owner denial, delivery lock, private reply brief on a released project, provider receipt binding, explicit consent, assistant-mode API blocking before decryption, and no retry of incomplete/uncertain generation.
- API calls in acceptance tests were mocked. Global network fetch was denied in those tests. No paid/live generation or research run was performed.
- Production build/typecheck passed; 50 routes generated. Starter runtime trace contains exactly eight approved sources.
- Upload dry-run: **377 source files**, exactly eight approved starter files, **zero forbidden/private paths or user media**.
- Actual supported browser QA used fictional localhost fixtures: initial screen, manual answer selection and review controls. Phone-width DOM check: document width **375**, scroll width **375**, both stacked answer cards **343px**. The temporary viewport override was reset. Desktop screenshots were saved; the full-page mobile screenshot capture failed, so no successful mobile screenshot is claimed.
- Screenshot proofs: `.qa-temp/pro-api-2026-11-02/workbench-start.png`, `comparison-desktop.png`, `comparison-choice.png`. These are fictional UI examples, not generated results for TASTE & DARE.

## Deployment checkpoint

Local checks passed. The staged candidate passed **51/51** anonymous, non-delivering checks, including the new advanced-settings route. The prior live alias was re-inspected and still matched the baseline before promotion.

Promoted **`dpl_68LBqFPM9cype3pXsvJgZvRt6dLi`**, https://creatorcrew-studio-5jnx1mz6x-pitujames.vercel.app, to **https://creatorcrew-studio.vercel.app**. The public alias then passed **51/51** anonymous page/auth-boundary checks. Saved reports are `.qa-temp/pro-api-2026-11-02/candidate-smoke.json` and `public-smoke.json`.

Rollback baseline retained: `dpl_QzmBPp28EPXkEcrESL1XXuCcQEsM`, https://creatorcrew-studio-9ci4htiss-pitujames.vercel.app. No migration was introduced and no rollback was needed.

Preserve runtime AND build flags: automation paused; Story publishing, requested DMs and editor sharing false; assistant pilot enabled with its existing pilot email; Drive-media flag true. No worker tick, public social action, purchase, permission/security change, database migration or existing-project rewrite is authorized by these checks.

All seven listed runtime/build flags were explicitly preserved on this deployment. The temporary QA browser tab was closed and its owned localhost preview process stopped after QA. No production signed-in browser access was attempted.

## Acceptance limits

Fresh Pro/API generation quality and the signed-in production copy → save → handoff journey remain unverified. The prior authenticated production browser-origin approval has not been granted; no attempt or workaround was made. Anonymous deployment checks establish availability/auth boundaries only. This is feature evidence, not whole-site production-readiness sign-off.
