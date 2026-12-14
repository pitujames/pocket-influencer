# CreatorCrew — shoot-worthy ideas update

23 October 2026. Status: implemented and deployed; subsequent approved live AI-output acceptance **did not pass**. See [the actual live acceptance result](IDEA_LIVE_ACCEPTANCE_2026-10-23.md). No new shoot-worthy batch was delivered; at least one story-step format failure was observed. Earlier implementation evidence below does not certify fresh creative quality.

## Why this changed

The creator's screenshot showed a lucky-card game at a friend's food spot and a calculator-timer game at a subscriber's spot. They had structured fields but weak premises: swapping the person/place left substantially the same episode, the food was incidental and the viewer's useful takeaway was unclear. A successful generation response is not proof that an idea deserves a shoot.

## What changed

1. New food-show proposals require a `shootBrief`: specific human tension, a useful takeaway to capture from real footage, and three to five concrete pre-shoot confirmations. These are proposed filming requirements, not verified dishes, prices, reactions or results.
2. The story-room prompt applies a swap test: changing friend to subscriber or venue names must not be the only novelty. It asks for one strong proposal rather than padded slots. The existing maximum remains two new food-show cards per successful generation.
3. Opening hooks are limited to 24 words and 140 characters, and appear immediately below the title on new cards.
4. Independent commissioning review now also scores usefulness and distinctness. Every score must reach 8/10, with approval and existing safety/factual/fairness conditions passing. These are internal editorial gates, not algorithm weights or a prediction of reach.
5. Deterministic checks reject the observed lucky-draw, calculator/stopwatch and detachable-party-game defects. Safe mechanics explicitly supplied in a creator's current setup are preserved rather than silently replaced. These bounded checks are not a universal measure of creativity; semantic quality still depends on the model review and creator judgment.
6. The accepted server review stamps version 2; model-generated version claims cannot bypass review. Full brief and checks carry through Radar selection and Idea Lab into Plan/specialist context.
7. Cards display why this matchup matters, what to capture for the viewer and an expandable pre-shoot checklist. A single card spans the discovery grid instead of leaving half the idea area empty.
8. Older food-show suggestions remain readable and visibly marked for fresh review. New selection and paid expansion of a legacy batch are blocked at the server as well as in the UI. Existing selected projects, plans, publications and Channel DNA are unchanged. Saving an original personal thought without an AI direction remains supported. Unrelated creator formats are not forced through food-show requirements.

The channel remains a people-led entertainment show; this change does not turn it into compulsory restaurant reviews or food quizzes. Food may be the reward, while the footage still records an honest useful order/receipt/recommendation detail. There are no forced save/share prompts or invented reach promises.

## Verification and deployment

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| Final regression suite | **449 passed, 6 skipped; 455 total** |
| Test files | 91 passed, 6 skipped; 97 total |
| Final optimized Vercel build | Passed |
| Protected staged candidate | **28/28 non-delivering checks passed** |
| Public domain after promotion | **28/28 passed**, 23 October at 12:20:40 UTC / 17:50:40 IST |
| Signed-in live Ideas | New legacy-review banner and disabled fresh-selection control observed; 15 existing projects retained |
| Local visual fixture | Full-width single card, prominent hook and expanded/collapsed checklist checked; desktop and narrow layouts inspected without observed document overflow |
| Fresh paid AI output | Later approved and run once; **not passed**, previous batch preserved. See IDEA_LIVE_ACCEPTANCE_2026-10-23.md |

The local narrow-layout check initially reported a 390px viewport. The final narrow screenshot reports 658px; it must not be presented as final 390px device certification. The desktop measurement was 1440px, with the single card matching its discovery-grid width. Browser overrides were reset after checks.

New regression coverage includes both screenshot mechanics, short hooks, normal timed turns, explicit creator-game preservation, incomplete briefs, weak usefulness/distinctness verdicts, forged review markers, duplicate human premises, legacy UI/server gates and complete Plan handoff. Six real-provider tests were intentionally skipped.

Live: https://creatorcrew-studio.vercel.app/ideas

Final deployment: `dpl_23aFjArBaWwhiggVzvBMFkMdbFmk`

Immutable candidate: https://creatorcrew-studio-rdt1tfysr-pitujames.vercel.app

Release label: `2026-10-23-shoot-worthy-ideas-final`

Previous public deployment / rollback target: `dpl_9RTD6Y959UjW9iMmTHqLSu9yDmnN`, https://creatorcrew-studio-56t4fhe9h-pitujames.vercel.app

The final candidate was staged without assigning the main public domain, checked, then promoted only after confirming nobody had changed the prior public deployment. Staging reused existing production settings/database configuration, not an isolated preview database. Checks did not mutate production data or call paid AI. A prior visual candidate was superseded before main-domain promotion.

248 source files were uploaded. Environment files, credentials, reports, screenshots, tests and local caches stayed excluded. No migrations, deletions, provider/model switches, permission changes or new projects were made in this update. Original working source at `D:\CREATOR CREW` was preserved. Story and requested-link DM flags remain false. The additional local ideas fixture returns 404 on both staged and public deployments.

## What the screenshots establish

- [Live Ideas](qa-ideas-live.png): the deployed review banner and preserved selected projects. It intentionally still shows the old stored batch; no paid regeneration was silently run.
- [Desktop fixture](qa-ideas-desktop.png): the new brief layout with a manually written fictional example, not proof of model output.
- [Narrow fixture](qa-ideas-mobile.png): the expandable checklist and hook, also manually written illustrative content. See actual viewport limitation above.

The computer-use skill was used for direct browser inspection and screenshots. Those visual checks identified and prompted the full-width single-card correction; no social sends or account settings were changed through the browser.

## Next acceptance step

The active model was observed as Gemini `gemini-3.5-flash-lite`; its key/model were not changed. Approval was requested for one real Radar run to inspect actual creative quality. Normal generation uses three model calls, a second quality attempt can make six, and technical retries can make up to twelve within the deadline. Research allowance is also used; an exact monetary estimate is unavailable here. No run was made while approval was pending.

When approved, run one update, read every returned premise/rule/hook/takeaway, and apply the same shoot-worthiness standard. Reject weak output rather than declaring the system creative because its tests pass. A successful run replaces the suggestion batch; existing selected projects remain intact. No idea should be posted or filmed automatically. Public sends and paid tests remain subject to the creator's approval.

Existing provider setup and broader release acceptance limitations remain documented in [the deployment report](DEPLOYMENT_REPORT_2026-10-23.md) and [rollout guide](RELEASE_ROLLOUT.md).
