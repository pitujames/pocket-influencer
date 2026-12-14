# Full journey audit — 22 October 2026

Latest continuation: [24 October zero-spend hardening and release gates](ZERO_SPEND_HARDENING_2026-10-24.md). Earlier live provider evidence: [24 October full-site report](FULL_SITE_VERIFICATION_2026-10-24.md). The observations below are historical, not the current acceptance result.

Update, 23 October 2026: this document preserves the historical pre-deployment audit. The updated implementation is now deployed. See [the current deployment report](DEPLOYMENT_REPORT_2026-10-23.md) for resolved issues, 428 passing tests, staged/public verification, signed-in persistence and remaining provider acceptance. Historical observations below are not fresh API confirmations.

This is a bounded audit, not a certification of every provider action. The production UI was inspected with the owner's signed-in session; no paid generation, uploads, publications, Stories, replies or DMs were executed. Historical receipts are not fresh integration tests.

| Area | Result | Evidence / reproduction | Impact and next action |
|---|---|---|---|
| Landing/login/privacy | Works (observed earlier this session) | Public pages rendered; Google button reached Google's real sign-in | Retest on preview after changes |
| Project library / switching | Works for observed navigation | Existing 13 projects; selecting Learn changed the active project and stage links | Test search, refresh, keyboard and mobile separately |
| Direct-upload creation | Works | Created `CREATORCREW TEST — Full Journey`, ID `cc8b947c-ab79-4db3-957f-96f1d3ea13bb`; library became 14 projects; upload screen opened | Keep this disposable project; no media or public content attached |
| Stage progress | Confusing | Direct-upload test immediately shows Foundation, Idea and Plan checked and 50% | Explain that this route intentionally skips planning; percentage is workflow progress |
| Foundation | Not tested for mutation | Existing DNA recognized by setup and account screens | Do not overwrite owner DNA to simulate onboarding |
| AI Brain | Saved configuration renders; fresh generation not tested | Active Gemini and saved OpenAI displayed | Paid test requires cost disclosure and approval |
| Ideas / Plan | New generation not tested | Source has structured story, SEO, timing and engagement contracts | Missing explicit watch/save/share reasoning; add to new plans, preserve old plans |
| Edit | Form/empty state works; file transfer not tested | Upload disabled until file chosen; private upload copy visible | Add plan-linked checklist without claiming video analysis |
| Publishing | Historical state works | Four provider-confirmed receipts and permalinks on existing project | Fresh publish, scheduling and duplicate recovery require mocks and approved provider tests |
| Story distribution | Missing automation | Existing share kit exports a generic PNG and requests manual posting | Add branded editable assets and separate approved delivery jobs |
| People tagging | Missing in publishing request | Instagram request has video and caption, but no `user_tags` | Add confirmed exact handles; distinguish real tags from mentions/collaboration |
| Accounts | Works for observed health view; trend copy confusing | Four connected; Pinterest/Snapchat/X developer setup required; YouTube says Up with insufficient-history wording | Capability-specific guidance; connected is not a delivery guarantee |
| Engage | Empty state honest; fresh delivery not tested | No imported comments on inspected project; zero verified automatic checks; opt-in off | Preserve opt-in, owner exclusion and ambiguous-send lock |
| Learn | Saved snapshots render | Four platform snapshots, dated October 20; YouTube Analytics service disabled reported | Prioritize saves/shares/retention; label source and capture per platform |
| Security / ownership | Partial evidence only | Signed-out automation 401; session null; HTTPS/HSTS present | Mock cross-user actions; add security headers; two-account provider tests remain pending |
| Mobile / accessibility | Not fully tested | Existing screenshot at browser viewport is readable; no complete device matrix | Preview QA at 390px and desktop, keyboard and long copy |

Priority: blocked/missing release functions → truthful status and capabilities → workflow friction → polish. Production behavior remains unchanged until deployment is approved.

## Additional checks during implementation

- Foundation: saved form sections and controls render; intentionally did not save or alter the owner's DNA.
- Search: entering `CREATORCREW TEST` returned the correct project link; Clear search reset it. Profile menu expanded. Logout was not tested because it would end the owner's session.
- Ideas: `?new=1` opened the composer; Close returned to Radar. View evidence opened an analysis dialog with source URLs and capture dates. No generation or research-refresh request was run.
- Radar discrepancy: the UI called an 82-hour-old set "usable" while source material included an October 15 capture. The current source's selection path did not check evidence expiry despite the older audit claiming it did. Local changes now propagate expiry, label saved results honestly, disable stale selections, and re-read fresh evidence before a trend-backed plan. A captured place is not automatically proof of a rising trend.
- Local preview: watch/save/share cards, editable Story headline and image preview, people controls and metric availability rendered on desktop and at 390×844. The phone viewport had no document horizontal overflow; keyboard Tab moved from headline to announcement message. Timestamp hydration mismatch was reproduced and fixed with deterministic UTC display. These are fixture visual checks, not live provider confirmation.
- Direct uploads now label Idea/Plan as skipped rather than completed and show progress within their actual route.

The audit does not claim every provider action or every browser/device was tested. Fresh AI generation, real file transfer, public publication/Stories, real DMs, provider permission expiry, and two real user accounts still require the explicit approvals and isolated preview setup described in RELEASE_ROLLOUT.md.

## Follow-up user-experience pass (local implementation)

- Replaced the long release page with three ordered steps: review copy, prepare Story, publish. A single connected platform editor is visible at a time; other/manual destinations remain available.
- Verified local caption edits and discard restore the input, platform switching shows the matching editor, Story headline edits update the preview, and Story discard restores the previous fixture. Unsaved work blocks step changes and warns before ordinary link navigation/page exit.
- The approved-release fixture opens the delivery step with private YouTube upload wording. The actual YouTube description and confirmed Instagram person tags are shown in the reviewed delivery package. Every real send asks for destination/visibility confirmation.
- Main post and Story/requested-link results are visible separately in the delivery step; manual completion remains creator-reported, not a provider success claim.
- Optional advanced briefs/reply setup are collapsed. The next action is clearer in Plan, Engage and Learn. Scheduled-only delivery no longer counts as an available comment/learning workflow.
- Desktop and 390×844 fixture checks were repeated without document-width overflow. These changes are local, not deployed to the Vercel app. Fresh saved-state persistence and provider outcomes remain untested, as listed above.
