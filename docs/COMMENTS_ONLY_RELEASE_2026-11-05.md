# Comments-only release — 5 November 2026 (IST)

## Scope and current rollout

A dedicated /comments workflow and Home action were implemented for using replies on videos already posted through CreatorCrew or natively through a connected creator account. The release is live and its scoped production acceptance is recorded below. This is not whole-site production-readiness sign-off.

The new workflow is Choose video → Choose replies → Review & start. The creator chooses the account/Page, published destinations, ready-written thanks versus exact keyword-requested link versus reviewed AI drafts, and a one/seven/thirty-day period or until paused. Public rules require an explicit review checkbox. Draft-only mode never activates automatic delivery or invokes a model.

No video download, media upload, repost or extra video copy is involved. Google Drive remains the selected preference for video/media storage elsewhere in CreatorCrew. Small project links, rule settings, comment metadata and delivery receipts stay in the existing app database for ownership, expiry and duplicate prevention. This is not a claim that the database has moved into Gmail/Drive, or that all existing media has been migrated.

## Final local validation

- 1,150 offline tests passed; six live/model suites intentionally skipped; zero test failures in the final bounded-worker run.
- An earlier unrestricted parallel run timed out while creating a pre-existing PGlite video-renditions test database. No assertion failed; the complete rerun with two workers passed. No test or production behavior was weakened to hide the timeout.
- TypeScript typecheck passed.
- Next.js production build passed.
- Download traces: exactly eight approved native starter files and twelve approved Companion runtime files.
- Final upload audit: 435 source files / 4,820,435 bytes; zero forbidden credentials, private connection files, workspace caches or video/archive files. Only the two existing app/extension icon images were included.

Offline cases cover native owner identity, foreign/stale/tampered selections, duplicate project reuse, native public-status reconciliation without replacing approved publishing copy, exact-link validation, selected-platform scope, public approval, scheduler readiness, end dates, pause preservation, no-model draft mode, in-flight rule changes and dispatch-time expiry/version checks. Existing legacy rules are compatible and are not migrated by deployment.

## Release candidate

Corrected candidate: https://creatorcrew-studio-ptvgvndhe-pitujames.vercel.app
Deployment ID: dpl_AW8sEUmE54TkaHJfrmKHavDjKbz2
Target: Production, initially unaliased; Ready.

The earlier unaliased candidate dpl_483QhFdWUdmWpL331iazEZao8huG was superseded before promotion by the corrected candidate above. It is not the intended public release.

## Local user-interface acceptance

The guarded local preview used fictional data, with save and native provider operations disabled. The three-step choose/style/review flow, exact link/keyword preview, invalid HTTP-link recovery, explicit AI draft-only review and mobile layout were inspected through supported browser controls. At 390 × 844, document width matched the viewport with no horizontal overflow. This was local UI evidence, not a real provider delivery receipt.

## Existing automation boundaries

Existing cron-job.org job 8793405 and eleven previously enabled published project records are preserved. The prior provider-confirmed automatic Instagram thank-you remains historical delivery evidence; it is not a new delivery from this release. See docs/AUTO_REPLIES_ACTIVATION_2026-11-05.md for that activation.

No new paid API/model calls, permission grants, public posts, Stories or DMs are part of this release. The two-minute cron signal rotates across projects/platforms; it does not guarantee every video is checked every two minutes. Existing per-project daily caps and duplicate/uncertain-delivery protections remain in force.

## Rollback

Previous public deployment: https://creatorcrew-studio-hqib046qn-pitujames.vercel.app
ID: dpl_9NELGv4TttXyXkJoK9cas9VTZYvh

Before rolling back to code predating this feature, pause the comments cron job or disable configured policies. Older code does not enforce new commentSettings/expiry fields; never let it resume newly configured campaigns under older interpretation. Preserve receipts and uncertain deliveries; never blindly resend. No global/legacy publishing or messaging queues should be unpaused.

## Production acceptance

- The corrected deployment dpl_AW8sEUmE54TkaHJfrmKHavDjKbz2 was promoted successfully. Public alias inspection confirmed creatorcrew-studio.vercel.app resolves to creatorcrew-studio-ptvgvndhe-pitujames.vercel.app (Ready).
- Candidate access checks: 57/57 passed (Vercel-authorized access, anonymous to the app), checked 2026-11-05T05:48:35Z.
- Public production checks: 57/57 passed, checked 2026-11-05T05:49:25Z. These reject unauthorized publishing, automation, Drive and assistant endpoints and keep local preview pages unavailable in production; no provider delivery is triggered by those checks.
- Signed-in Home showed the original four actions plus I need comment replies. Its link opened /comments without the full creation/publishing journey.
- The initial live dashboard displayed all eleven existing enabled project policies with their actual linked platforms. No existing policy was edited during this acceptance.
- Native owner lists succeeded on all four connected providers: Instagram tasteanddare (20 videos), YouTube TASTE & DARE (15 public processed videos), Facebook Page TASTE & DARE (9 video posts), Threads tasteanddare (17 videos). No new grants were requested. These are fresh list-read results, not fresh public reply-write receipts.
- Selecting the already-linked Foodie Mood Threads video reopened the original Foodie Mood title and all four saved platform destinations, reusing its existing project. Its existing reply settings were not saved or overwritten.
- One genuinely native Instagram reel was linked into the comments-only flow, with no media download/upload/repost: https://www.instagram.com/reel/DfVCoW1vko_/ . Its public caption begins A quick glimpse of all the amazing moments, delicious food, exciting places & unforgettable experiences! The private engagement-only project is 16cecefb-1471-4581-8f1c-b84e75ee8e6e.
- Under the existing user authorization for ordinary public replies on their reels, its exact Short thank-you / Instagram / seven days / include eligible last-seven-day comments rules were reviewed and saved. The actual inbox displayed Auto replies on and its saved stop time. No custom location or other link was invented.
- Free Sync comments returned four real Instagram comments and explicitly reported no AI request or public reply was made. They remained unsent in the reviewed inbox; no public test comment or manual test reply was created.
- Pause replies persisted Off without losing the seven-day rules or backfill setting. Reopening Edit showed those saved values. The same reviewed rules were enabled again, with the final displayed end time 12 November 2026, 11:24 am IST. The final inbox showed Auto replies on / Short thank-you replies / zero provider-confirmed replies / waiting for its first scheduled background check.
- Navigating this imported project through /engage redirected to its /comments inbox, retaining its saved status and synchronized comments, without creation/edit/publishing stage navigation.

Final native reel inbox: https://creatorcrew-studio.vercel.app/comments?project=16cecefb-1471-4581-8f1c-b84e75ee8e6e
General entry: https://creatorcrew-studio.vercel.app/comments

## Honest remaining verification limits

The new native reel has a saved active policy but no new provider-confirmed automatic reply receipt at this acceptance checkpoint; its scheduled check is queued in the normal rotation. The prior genuine automatic Instagram reply is recorded separately in the activation report. No newly delivered automatic custom-link reply, real end-of-period boundary or AI-generated Pro draft is claimed here. Exact-link, expiry, concurrency and ownership rejection were verified offline; normal public provider delivery still depends on a real eligible comment and the existing connected account grants. X/Pinterest comment automation, likes-only DMs, whole-site readiness and migration of all existing video storage are outside this release.

