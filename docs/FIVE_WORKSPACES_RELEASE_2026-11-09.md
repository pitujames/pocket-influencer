# Five workspaces — 9 November 2026

## Scope

The creator requested a clean, modern home with five areas covering the existing site. This release changes navigation and adds scoped overview pages. It does not certify every integration or automatically enable additional delivery features.

| Home area | Included work |
| --- | --- |
| Connections & health | Seven social platforms; saved permission and metric dates; native analytics links; Gemini and Meta AI Companion handoff; optional API settings; Drive; Channel DNA; separate posting/comment-worker status; detailed readiness. |
| Ideas | I need an idea, I have an idea, best outliers; existing location/platform/format/provider controls; saved references and ideas. |
| Planning | Selected video context; full plan; hook/camera/story; titles, SEO and participation; saved specialist plan; edit/video versions; editor handoff. |
| Post & engage | Direct upload; reviewed release and scheduling; standalone existing-video comment rules; comments/drafts; AI reply drafting; separate scheduler connections; saved release calendar. |
| Learn & improve | Platform-scoped saved results; per-video learning; assistant analysis; next-idea handoff; content calendar. |

The sidebar and mobile menu follow the same five areas. My projects, search, profile and new-video entry remain available. Existing deep links and project records remain intact. Project-specific actions require an explicit owned video instead of silently selecting a different one.

## Performance and boundaries

- Home now reads saved permissions without token refresh or provider calls.
- Hub reads project/channel-owned database fields; they do not select encrypted credential fields, run a model, sync a provider, mutate records or send a public action.
- Foreign channel/project IDs and conflicting selected context fail closed. Older explicitly selected owned projects remain resolvable outside the recent list.
- Saved account permission, worker completion, provider delivery and assistant subscription status remain distinct. Latest-video metrics are labelled separately from account-wide totals; unavailable metrics are not presented as zero.
- Existing posting/reply settings, explicit content approvals, disabled Story/DM capabilities and security/ownership controls are preserved.
- Responsive layouts, keyboard focus, smaller-screen navigation, readable loading feedback and reduced-motion support are included. No claim of universal lag-free performance is made from visual review alone.

## Verification

- Local desktop review: Home, Planning, Connections and Learn/calendar.
- Local 390 × 844 responsive review: Ideas and Post & engage. DOM measurement on Ideas: content width equals client width (375 px after scrollbar); no horizontal overflow.
- Complete offline regression: **1,290 passed, six live/model tests intentionally skipped, zero failures**. Final proxy change additionally passed 26 targeted tests and TypeScript.
- New integration tests use isolated PGlite and prohibited network access. They verify ownership isolation, no credential serialization, no mutations, and no provider requests on all five pages.
- Local production build passed. Exact runtime trace checks: eight starter files and twelve Companion files.
- Deployment upload audit: 461 source files, zero forbidden/private files, zero user media/generated documents. The audit explicitly recognizes only the three new public `src/app/workspace` source files; other private workspace paths remain prohibited.
- The first preview passed 66/67 checks. Its sole failure was Next streaming a 200 for an unknown workspace name. A narrow route-name gate now returns a real 404 before streaming; known pages still use normal authentication and owner checks.
- Fresh actual signed-in Home was observed as TASTE & DARE after the earlier Google login fix. No Google account/security screen was accessed.

## Deployment

- Final preview: **dpl_BsKzgfYE4kbNpciVWKqrTdpadXsX**, https://creatorcrew-studio-cmohm835g-pitujames.vercel.app, READY, **67/67** anonymous checks passed.
- Current production: **dpl_7eRUAm6bYezRvv7oTamEcLMVpZqh**, https://creatorcrew-studio-atm4aqv3i-pitujames.vercel.app, READY. Public https://creatorcrew-studio.vercel.app was separately inspected after promotion and resolved to that exact ID.
- Public verification at **9 November, 14:31:51 IST**: **67/67** anonymous, non-delivering checks passed. The production candidate also generated a valid identity-only Google login URL with state/PKCE and no inherited Drive/YouTube grants.
- Rollback: **dpl_4k2bvmQJPDPVMvaGm9aksbknvLk1**, https://creatorcrew-studio-had9dr87u-pitujames.vercel.app . This retains the urgent Google login fix but predates the new navigation. A rollback never cancels native provider-held schedules.
- Evidence directory: `.qa-temp/five-workspaces-2026-11-09/` (offline reports, build, upload manifest audit, preview/public checks, production/alias metadata).

## Actual signed-in verification

- Refreshed the creator's existing public Home: TASTE profile, exactly five workspace cards, **4 of 7** saved social connections.
- Opened live Connections: correct TASTE & DARE channel, four connected social permissions, three unconnected platforms, dated saved video metrics, native dashboard links, separate Companion/API/Drive states, and recent separate comment/posting completions. Facebook views correctly remained **Unavailable**.
- Opened Ideas and its I need an idea brief: correct Channel DNA, Thane location, short-video format and Gemini / Meta AI / My API choices. No AI message or generation was started. Companion correctly reported that this in-app browser needs the supported Chrome setup.
- Selected existing **CREATORCREW TEST — Full Journey** through the actual project picker. Selection navigated to `cc8b947c-ab79-4db3-957f-96f1d3ea13bb`; planning links carried that same project and owned channel.
- Followed Next to Post & engage and Learn & improve. Both preserved the exact project. Release/reply controls, results/team links and the empty saved schedule calendar rendered successfully. No schedule was created and no content was sent.
- The older 45 projects remained visible. This is navigation/read acceptance, not fresh AI, publishing, reply delivery or Drive-transfer acceptance.

## Still separate acceptance work

**Later user-reported data issue:** connection cards show the most recently captured video snapshot as “Latest video views”, without identifying that video. Native latest-Short and account-wide Instagram screenshots do not reconcile with this presentation. The earlier signed-in rendering checks did not establish metric semantic correctness. See NOTED_ANALYTICS_SCOPE_MISMATCH_2026-11-09.md. User requested note only; no website change or sync was performed.

This reorganization is not a new successful publication, Drive transfer, Pro generation/save acceptance, Story/DM delivery, complete historical-comment coverage, two-person browser acceptance or public-launch certificate. Those require their own actual receipts and remain governed by existing permissions and cost restrictions.
