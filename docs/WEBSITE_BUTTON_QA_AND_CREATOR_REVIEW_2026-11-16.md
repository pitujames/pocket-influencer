# CreatorCrew — Live Button QA and Creator Review

Audit date: 16 November 2026, Asia/Kolkata. Signed-in channel: TASTE & DARE.
Production: https://creatorcrew-studio.vercel.app/

## Verdict

**Useful parts work, but I would not yet rely on this as my daily autonomous creator team.** I would use the saved hook comparison, practical shoot sheet, teleprompter, reviewed release packages, comment inbox and delivery receipts. I would not trust the current channel diagnosis, claimed agent intelligence, bot automation confirmations or promised automatic DMs.

The principal problem is accuracy and continuity, rather than the number of features. Several screens look polished while presenting preset claims as channel-specific conclusions. A creator could make the wrong content decision or believe a reply rule is running when nothing was saved.

This was an audit, not a repair/deployment task. No application code or production deployment was changed. No public post, schedule, comment, Story, DM, account permission, Channel DNA or security setting was changed. No paid AI/model request was started.

## What was independently verified today

| Check | Actual result | What it proves / limits |
|---|---|---|
| Signed-in desktop UI | Tested across Home, five workspaces, Ideas, Discover, Hooks, Plan, shoot sheet, Edit, Publish, Comments, Engage, Learn, Analytics, Accounts, API settings, schedulers, Storage, Handoff and library | Real current user journey; this is not an anonymous-route-only review |
| Private draft persistence | New QA hook draft saved, reopened, selected through two comparison rounds and handed into an owned project | No AI generation; synthetic clearly named QA content only |
| Private shoot/handoff persistence | Filming progress persisted after reload, then reset; handoff revision 1 persisted | No sharing, media, editor invitation or release approval |
| TypeScript | `npm run typecheck` passed | Static type check only |
| Offline tests | **1,419 passed, 1 failed, 1,420 total** | Six live integration test files explicitly excluded; not reported as six executed skips |
| Public smoke | **69/69 passed**, captured 2026-11-16T07:26:39.063Z | Anonymous/auth-rejection/public endpoint checks; does not certify signed-in sending |
| Current production inspection | READY, `dpl_4RyJVFL1X9dveMaMKqLqQMqv1Dyu` | Existing deployment inspected, not redeployed |
| Phone layout | **Not verified** | Requested viewport override did not change the actual 1265×720 browser surface, even after one reload; reset afterwards |
| Fresh build | Not run | No build-success claim for this audit |
| New social delivery / timed execution | Not run | Current request was testing, not authorization to create public test activity |

Immutable inspected host: https://creatorcrew-studio-f2ltuk3ax-pitujames.vercel.app

### Offline test failure

`tests/channel-intelligence-render.test.ts:15` fails because it expects the previous heading “Find a posting window worth testing” in the Analytics render. The current render replaced that section introduction. This is a rendering/copy contract mismatch; it is not by itself evidence of a runtime crash. The independently reproduced analytics truth defects below are more serious than this stale assertion.

Evidence files:

- `.qa-temp/website-qa-2026-11-16/offline-tests.json`
- `.qa-temp/website-qa-2026-11-16/public-smoke.json`
- `.qa-temp/website-qa-2026-11-16/public-home.html`
- `.qa-temp/website-qa-2026-11-16/deployment-inspect.json`
- `.qa-temp/website-qa-2026-11-16/audit-summary.json`

## Highest-priority findings

### 1. P1 — A food challenge channel receives a fabricated tech diagnosis

**Reproduction:** Open Analytics for TASTE & DARE. Expand Channel DNA: the saved niche is food entertainment, challenges, real reactions and Thane. The new diagnostic instead recommends camera/battery comparisons, phone settings and tech formats. It displays a 92/100 momentum score, numerical performance benefits, exact best days/windows and retention conclusions. Further down the same page, the measured posting-window sections correctly state there are zero comparable samples / insufficient comparable data.

**Root cause:** `src/domain/channel-audit.ts:81–87` classifies any niche containing `ai` as tech. The word `entertainment` contains `ai`, so this actual food DNA is misclassified. Most diagnostic content then comes from `NICHE_TEMPLATES`, rather than the channel's measured results. `generateChannelAudit` at approximately lines 495–548 starts its score at 78 and adds bonuses for historical platform records and post count. It does not calculate growth momentum or retention health. Historical posts/samples also stand in for current connection status.

**Impact:** A creator is told to pursue the wrong content and trust invented precision. Correct saved metrics below cannot repair the misleading first impression.

**Correction:** Remove unsupported scores/lifts/durations/windows from diagnosis. Use explicit DNA categories and verified metric availability. Show an observation, its actual sample/window, uncertainty and one experiment. Historical publication, current OAuth connection and fresh sync success must remain separate.

### 2. P1 — Bot diagnosis and claimed team binding are preset, contradictory and not enforced

**Reproduction:** Open Crew Studio Bot → My Channel Analyzer. It shows an 84/100 score and fixed reach, watch-stability, intro-drop and timing claims, despite Analytics showing 92/100 with a different diagnosis. Competitor Radar claims that global/national/local competitor formulas have been secretly bound to the agents, without showing evidence or actual source inspection.

**Source:** `src/components/CrewBot.tsx:1014–1054` contains the fixed diagnosis. Competitor claims are around lines 637–666. `src/components/ChannelAnalytics.tsx:198–209` says “AI Crew Brain Sync: Active & Enforced” and that all tools follow diagnosed rules and 28 seconds. The generated audit directives were found in the report-producing path, not an actual universal execution policy across those tools.

**Correction:** Route the bot to the same evidence-backed channel analysis as the main page. A preset creative example must be labelled as an example. Replace “bound/enforced” with the actual saved handoff/revision and consumers that received it. Never claim a universal 28-second rule.

### 3. P1 — Typing a keyword falsely confirms automatic reply activation

**Reproduction:** Crew Bot → Auto-reply & Link rules → Keyword Link Reply → type `LOC_QA` → Send. Actual response: keyword “set ho gaya”, the verified worker will instantly respond, and “bina account ban ke risk”. No video, confirmed link, duration or saved rule was selected. The same card then offers “Open Comments Hub to Activate”, contradicting the success text.

**Source:** `CrewBot.tsx:422–438` is a local conversation branch, not a server rule save. Its `/comments?setup=1&keyword=LOC_QA` destination does not consume the keyword parameter (`src/app/comments/page.tsx:9–13`). The quick keyword chips have been improved to say draft prepared, but the typed-text branch remains wrong.

**Impact:** This directly explains why a user can believe auto reply is ON while the intended rule was never created.

**Correction:** One actual rule-creation path: choose owned video → reply type/link/keyword → duration/platforms → exact review → save → show server rule ID and last worker check. Until that response exists, say “Draft only”. Do not promise instant delivery or zero account risk.

### 4. P2 — A selected bot idea becomes a different script and loses its project handoff

**Reproduction:** Bot → new idea → Bandra blindfolded chutney guessing direction → corresponding Bandra chip. The displayed title stays on the selected concept, but script beats fall back to an unrelated extreme-spice/no-water script. “Phone Shoot Sheet & Prompter” opens `/plan/call-sheet` without the chosen script/project, producing “Shoot sheet unavailable”.

**Source:** `CrewBot.tsx:736` falls back to `beats.ghost_pepper` for an unmapped key. Links around lines 759–762 omit the project. The saved Foundation explicitly says never suggest dangerous eating, extreme spice, food waste or copied trends.

**Correction:** Remove unrelated fallback scripts. Missing mappings must ask for a valid direction or show an honest empty state. Persist the chosen idea/hook/beat revision before linking to its owned shoot sheet. Respect the actual saved DNA restrictions.

### 5. P1 — Public landing promises exceed working capability

The current anonymous HTML and `src/components/CreatorLanding.tsx` advertise fixed retention/watch-time/share uplift values and an immediate comment-to-DM service. The hook demo is preset/local composition, not a measured performance result or researched AI generation. Around lines 687–690, the public copy promises the bot immediately DMs a requested link/location, while the actual release/comment setup exposes public replies and manual/disabled DM capabilities.

**Correction:** Label the interactive demo and illustrative examples clearly; remove invented performance lifts. Describe the supported public-reply workflow. Show capability-specific eligibility and review requirements for any real DM feature. The anonymous page was fetched and source reviewed; its interactive demo was not clicked in a separate signed-out browser.

### 6. P2 — Expired connection hides the existing YouTube receipt in release detail

**Reproduction:** Open the already published Foodie Mood release. The YouTube platform tab says Confirmed. Its detail pane switches to Not connected / Connect YouTube / manual copying instead of continuing to show the existing published URL. Instagram correctly keeps its publication receipt visible.

**Source:** The connection branch precedes historical publication rendering in `src/components/PublishStudio.tsx` (and the older `PublishWorkspace.tsx:33–37`).

**Correction:** Always show the historical confirmed provider URL first. Show reconnection as a separate requirement for the next sync/action. Prevent an expired connection from implying the previous video still needs uploading.

### 7. P2 — Current integrations are not fully healthy

- **YouTube:** Fresh free sync reports that reconnection is needed. Historical analytics and saved publication records still exist. Some new “Active” indicators infer health from those records instead of current connection state. No reconnect was attempted.
- **Drive:** Saved connection and old quota snapshot show Connected. Clicking Check account & space failed with “Drive did not confirm this request. Refresh the saved status before retrying.” No archive, upload, deletion or permission change was attempted.
- **Public reference refresh:** A fresh free refresh was blocked by the existing YouTube connection; previous saved references remained available, with no paid fallback.
- **Editor view:** Owner handoff save works, but “Preview view-only brief” opens “This brief is unavailable” because editor read-only access is disabled. This is a correct access gate, but an unfinished advertised collaboration path.

**Correction:** Separate saved permission from fresh verification. Keep the last successful capture and actionable failure together. Disable or explain unavailable editor-preview links before users follow them.

### 8. P2 — The latest native videos can be absent from analytics and reply coverage

The free Instagram native-post list loaded posts from 16 and 15 November, while the channel overview's latest imported Instagram video was from 6 November. The overview honestly labels imported scope, so this is not a fabricated count. However, a daily manager cannot assume all new native posts are covered. Comments overview showed 31 videos ON and one connection-expired record; this is not proof every native reel has a working rule.

**Correction:** Show “New videos found — add to workspace/replies” with explicit per-video state. Do not present imported records as complete native inventory. Distinguish rule saved, last successful check, matching comments and confirmed replies.

### 9. P2 — Freshness/recovery and time displays need consistency

- An old saved test draft refuses Save and More ideas because channel/project/evidence context changed. This protective guard works and preserves old answers. The recovery requires manually starting a new brief; More ideas cannot directly create a new context while carrying the selected direction.
- Analytics says times are shown in Asia/Kolkata, but many metric/publication timestamps use `displayTime`, which always formats UTC (`src/domain/display-time.ts:2–4`). These are the same instants, but the promise and display disagree.
- Multiple setup panels, hub cards, alternate legacy entry points and the floating bot still offer overlapping ways to do the same task. WIP Meta AI/Gemini cards dominate some creative entry points despite being unavailable.

**Correction:** Preserve the user's selected work in a one-click fresh-brief recovery. Use the channel timezone consistently. Keep one primary next action per stage; move diagnostics and WIP setup into secondary settings.

## Button/control test matrix

Statuses: **Works** = the stated bounded action visibly succeeded; **Broken** = reproduced behavior failed or contradicted the promise; **Confusing** = works with misleading wording/continuity; **Blocked** = a real integration/access requirement prevents completion; **Held** = deliberately not executed because it would spend, publish, change access or touch user media; **Not verified** = evidence insufficient. Repeated instances of the same control are grouped. This is not a claim that every platform's public mutation was tested.

| Area / controls exercised | Result | Observed behavior |
|---|---|---|
| Home and five workspace navigation links | Works | All five hubs load; owned project context carried where links specify it |
| Header project search and clear | Works | Sushi search returned four saved matches; clear restored results |
| New menu and profile menu | Works / minor friction | Open correctly; menus can remain expanded through navigation; logout held |
| Project library search, stage filter, clear filters, Options | Works | Filtered/empty state and recovery work; handoff opens owned project |
| Home active project and quick actions | Works / Confusing | Correct QA project after selection; several parallel workflow presentations remain |
| Connections platform cards and latest video details | Works | Four platform panels, imported scope, captures, missing-data states visible |
| Why better/worse and comparison explanation | Works | Evidence and possible explanations shown separately; comparison windows explained |
| Connection/workspace settings disclosure | Works | Social, AI and storage entries visible |
| Accounts activity/permission guidance | Works | Saved access vs fresh action distinction appears |
| Connect another platform/setup gates | Works | Unconfigured platforms have setup guidance; not falsely connected |
| OAuth reconnect, revoke, account/official-profile save | Held | No account grants, tokens, security settings or profile changes |
| Analytics DNA disclosure and platform metric sections | Works | Actual saved food DNA and available/missing measurements readable |
| Refresh connected analytics | Works with provider blocker | 4/4 recent project syncs returned metrics; this is not 4/4 healthy platforms; YouTube needs reconnect |
| Analytics top diagnosis, score, duration/timing blueprint | Broken | Food DNA becomes tech advice; preset numeric claims presented as diagnosis |
| Brain Sync / enforce-all-tools claim | Broken | Visible claim exceeds implemented handoff evidence |
| Compact I need an idea filters | Works | Location, short/long format, filming preference and platform choices usable |
| Start idea scan | Works up to consent | Opens clear one-request/provider-usage confirmation; does not generate immediately |
| Scan Cancel | Works | Closes confirmation with no AI request |
| Approve & start / API generation / paid research | Held | No charge-capable generation executed |
| Source coverage and saved source references | Works / incomplete capability | 39 YouTube saved references; other public sources explicitly unavailable |
| Refresh DNA public references | Blocked | Existing YouTube connection required; old references preserved |
| Existing answer paste/review and task options | Works | Manual result review path usable without model invocation |
| Saved AI work list and draft reopen | Works | New QA draft persisted and reopened |
| Old draft Save / More ideas | Confusing, guard works | Rejects changed context honestly; fresh-brief recovery needs more clicks |
| QA hook comparisons A/B then B/C | Works | Two rounds; selected C persisted |
| Chosen-answer facts review and use hook | Works | Private owned project created; selected opening carried into Plan |
| Legacy I have an idea modal | Works | `?new=1` opens manual composer; Keep thinking closes it |
| Empty manual idea save | Not fully verified | Form stayed open and no project was created; exact validation feedback was not captured |
| Full paid idea → specialist master-plan generation | Held | No creative-quality or full-model acceptance claim |
| Plan chosen opening and first-shot/story disclosures | Works | QA selected hook and story visible in saved project |
| Shoot sheet open and beat controls | Works | Four saved beats, filmed counter 1/4 survived reload; reset restored 0/4 |
| Teleprompter open, start/pause, speed, font, mirror, notes, exit | Works on desktop | Controls responded; no phone responsiveness sign-off |
| Copy shoot sheet / Copy handoff | Partial verification | Success feedback visible; browser clipboard read returned empty, so exact copied contents not independently verified |
| Text download / Print PDF / OS share | Held | Not executed through an uncontrolled download/print destination |
| QA Edit and Publish prerequisites | Works | Draft plan/no video correctly blocks release and points to required step |
| Existing Edit tips / raw footage handoff disclosure | Works | Guidance opens; no media manipulated |
| Upload, transcode, version replacement, final playback | Held / not verified | No user video uploaded/edited; playback not certified |
| Publish Copy → Release → Publish tabs | Works | Reviewed existing release navigable |
| Delivered copy locks | Works | Already-delivered content cannot silently regenerate/save over the reviewed package |
| Platform SEO/description/keywords/people disclosures | Works | Saved package content visible; no person tags or provider mutations sent |
| Instagram historical publication detail | Works | Published provider status and URL visible |
| YouTube historical publication detail after expired connection | Broken / Confusing | Confirmed tab but detail hides the receipt behind connection/manual-copy controls |
| Release destination checkboxes and unsupported states | Works | Existing four selected; unsupported controls gated; no new release approval |
| Story review/manual instructions | Works up to capability gate | Manual requirements explicit; no Story sent |
| Requested DM / first-50-likers DM | Blocked / unavailable | Not misrepresented as operational in actual release settings; no DM sent |
| Publish now / schedule / batch / retry / actual tag delivery | Held | No public test sends or new approved release |
| Engage free Sync comments | Works with provider blocker | Four comments / three platforms returned, no AI drafts; YouTube reconnect needed |
| Real-comment local draft typing | Works | Local edit preserved through refresh/sync; subsequently cleared |
| Post this reply → review → Cancel reply | Works | Final confirmation separate; cancelled and text cleared; zero new public reply |
| Confirm public reply / Save real reply draft | Held | Neither executed |
| Existing delivered-reply locks and receipt panel | Works | Three historical Instagram confirmations visible; these are not new deliveries by this audit |
| Comment sync/check history disclosures | Works | Checked/matched/confirmed counts distinguished |
| Comments-only already-in-app / posted-elsewhere choices | Works | Clear separate routes; current imported records visible |
| Load my posted Instagram videos and search | Works | Native recent videos loaded; Foodie Mood search found matching record |
| Import a new native video | Held | Existing saved video used instead; no new import/rule record |
| Reply type, URL validation, duration, review steps | Works | Empty link rejected; Thanks preview and one-day local selection shown; approval required |
| Turn on / pause / change actual reply rules | Held | No approval checkbox/final activation, no legacy rule changes |
| Posting scheduler status | Observed ready | Recent cloud completion and setup state visible; no timed delivery test |
| Comment worker Check background status | Works | Fresh completion confirmation displayed |
| Private wake-up headers / cron / scheduler disconnection | Held | No keys read/copied, no service/account configuration changes |
| Calendar/workspace publishing overview | Works up to read-only view | Queue/heartbeat area opens; no calendar event or release created |
| Per-video Learn metrics and unavailable states | Works | Saved platform measurements and unavailable data distinguishable |
| Experiment / next idea guidance | Works up to read-only view | Observations do not establish causality; no DNA/experiment changes |
| API setup guide / saved provider configuration | Works | Guidance and saved status visible; saved configuration not treated as fresh generation test |
| Test generation / API activation/save | Held | Test button can invoke provider usage; no request or key exposure |
| Meta AI / Gemini Companion | WIP | Disabled/paused; no real direct Pro generation/save acceptance |
| Foundation read | Works | Food/challenge niche, language, region, never-suggest list readable |
| Foundation edits / rerun / remove | Held | Channel DNA unchanged |
| Storage saved quota/status view | Works as snapshot | Last saved capture date present; not proof of fresh access |
| Storage Check account & space | Broken / provider request failed | Drive did not confirm; no repeated attempt |
| Storage uploads / retirement / deletion / archive | Held | No media or file lifecycle mutation |
| Owner handoff save and reopen | Works | QA revision 1 and notes persisted after reload |
| Editor view-only brief preview | Blocked | Feature gate returns unavailable; no editor access granted |
| Bot reset/close and navigation shortcuts | Works | Health shortcut correctly links to real workspace |
| Bot keyword quick chips | Improved, draft only | Current chips explain activation still needed |
| Bot typed keyword | Broken | False success and instant-delivery claim without any rule save |
| Bot selected idea → script → shoot link | Broken | Unrelated fallback script and missing owned-project context |
| Bot My Channel Analyzer / Competitor Radar | Broken | Fixed scores/benefits and unsubstantiated hidden-team claims |
| Login/logout, new-user and second-user isolation UI | Not verified today | Existing signed-in account retained; anonymous checks alone do not certify these journeys |
| Mobile / touch / slow network / crash recovery | Not verified today | Desktop tested; viewport control did not take effect; no synthetic outage |

## Creator perspective: would I use it every day?

### Parts I would keep using

1. **Hook comparison → shoot sheet:** I can choose an opening, preserve it, and see what to film. The manually supplied QA hook C carried correctly into its saved plan and beat sheet.
2. **Practical filming controls:** Progress, start/pause, speed, font and mirror are usable. This reduces real shooting effort.
3. **One reviewed release with per-platform records:** Existing copy, destinations and actual confirmations are useful, with the YouTube receipt issue fixed first.
4. **Comments-only entry:** Loading an already posted video, choosing a bounded rule and reviewing the exact behavior is a useful standalone product.
5. **Honest measured data beneath the new analyzer:** Capture times, missing values, connection errors and receipt/check separation are worth retaining.

### Why I would not delegate the whole channel to it yet

- I cannot distinguish reliable channel findings from persuasive hard-coded advice quickly enough.
- The bot and main workspace disagree about channel health and whether actions happened.
- A chosen idea does not consistently become the exact saved next-stage content.
- My most recent native posts can be outside the inventory used for learning/replies.
- Public promises imply DM and autonomous research capability that the active product does not offer.
- Similar actions are scattered across a compact scanner, older Radar, workbench, hub cards and bot. Each additional route introduces a different expectation.

### Refinement I would make as a creator

| Daily creator need | Primary experience | Supporting detail kept secondary |
|---|---|---|
| Find today's direction | Location + format → start scan → 3 useful cards → More ideas → choose | Reference provenance, per-platform source availability, API setup |
| Turn my idea into a shoot | My idea → 3 competing hooks → choose → exact camera/voice/beat plan | Comparison reasoning and missing facts |
| Film | One project-bound phone shoot sheet / prompter | Notes, downloads, setup |
| Publish | One video, platform variants, copy, explicit IST schedule and one review | Capability limits, Story manual actions, provider diagnostics |
| Engage | Select owned video → reply method/link → duration → exact review → real status | Worker history, receipts, eligibility details |
| Learn | Latest imported video + scope/date + real observations → one next experiment | Raw metric capture history and missing values |

The floating bot should be a contextual guide into these actual saved actions. It must not operate a parallel pretend studio. The five-workspace navigation is a good foundation; adding another seven-step system on Home should not overwhelm the creator's next useful action.

## Fix and acceptance order

1. **Restore truth:** Correct niche detection; remove invented diagnostic scores/percentages/times and claims of globally enforced agent research. Align public landing promises and typed bot confirmations with actual capabilities.
2. **Repair continuity:** Map each bot idea correctly, preserve project/revision in every handoff, carry keyword drafts into the actual rule form, and keep historical publication receipts visible during connection expiry.
3. **Recover integrations:** YouTube reconnect by account owner; investigate the fresh Drive confirmation failure without changing grants or billing automatically. Explain disabled editor preview before navigation.
4. **Cover the daily inventory:** Surface newly found native posts, clearly show which videos have rules and fresh metrics, and keep one timezone throughout.
5. **Simplify:** One default creative path, one reply setup path, progressive disclosure for diagnostics/WIP. Provide a direct fresh-context recovery for old drafts.
6. **Then run missing acceptance:** Approved real model generation/complete plan save, approved real schedule and reply receipts, mobile/touch, two-user isolation, failure/retry/duplicate delivery and backup/restore. Tests must verify output truth, not just that a component renders. No public spam or invented success receipts.

Suggested release gates: food DNA never selects tech; no real observation is emitted without its evidence/window; chat “active” requires a server-saved rule; every next-step URL resolves the selected project; old confirmed delivery always remains visible; one successful approved timed execution and eligible reply are required before an automation sign-off.

## Private QA artifacts and cleanup

Created and retained for review, all clearly named QA/private/unapproved:

- Draft: `f7d640cc-e097-4f05-9119-f75045c717af`
  https://creatorcrew-studio.vercel.app/settings/assistant?draft=f7d640cc-e097-4f05-9119-f75045c717af
- Project: `2ded9c5c-7b4c-461f-9e2e-a41e4fac0aa8`
  https://creatorcrew-studio.vercel.app/plan?project=2ded9c5c-7b4c-461f-9e2e-a41e4fac0aa8
- Handoff revision 1 on that project: only a QA note; no folder, editor, due date or sharing grant.
- Filming progress restored to 0/4. Bot conversation reset/closed. Temporary second audit tab closed. Original user tab preserved.
- No existing real project was edited; free syncs updated only available comments/metrics/status captures. A temporary unsaved real-comment text used for the review/cancel test was cleared.

**Final sign-off: audit complete; whole-site production readiness not granted.** Current partial working capability is real, but the trust/continuity defects above must be fixed before I would use it as the channel's autonomous daily manager.

