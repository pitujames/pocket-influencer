> LATEST STATUS, 4 November 2026: the code below has since been extended and deployed. See AUTO_REPLIES_RELEASE_2026-11-04.md for current evidence. Free service/key sharing is approved; job 8793405 is saved but INACTIVE because the approved private header could not be transferred through browser clipboard controls. No completed scheduler heartbeat or real automatic send is verified. Earlier sections below are historical, not current configuration.
# Automatic replies and first-50 DM request - 4 November 2026

## Live verification

Used the already-approved signed-in CreatorCrew UI. On Foodie Mood (b9c570bf-19b8-4860-a572-58d87e985fdb), the UI showed automatic replies Not running / background delivery unavailable, 0 provider-confirmed replies, and Enable disabled. The latest prior sync was 1 November.

Ran the explicit free Sync comments action with includeAI=false. Provider sync at 2026-11-04 05:34 UTC (11:04 IST) confirmed Facebook, Instagram, Threads and YouTube. Six real comments were imported. This is read/sync confirmation, not eligibility for six automatic replies and not delivery confirmation. No draft-generation API, public reply or DM was invoked.

Existing comment code requires a completed fresh comments-only heartbeat before per-video enablement. No recurring scheduler is connected. Global pause remains true; Stories and requested DMs remain false. Current automated thank-you classification is deliberately narrow; ambiguous, owner, old/undated and sensitive comments are excluded. Saved claims and uncertain sends are not automatically replayed. These conditions were not weakened to make the UI appear active.

## Concrete free background configuration prepared

See .qa-temp/auto-replies-2026-11-04/scheduler-review.json. It specifies a two-minute GET to /api/automation/tick, with Authorization in a private header, comments_only mode and no model calls. No credential is included. cron-job.org officially supports free minutely calls and custom headers: https://cron-job.org/en/faq/ . Vercel Hobby's own cron is daily-only: https://vercel.com/docs/cron-jobs/usage-and-pricing . No paid plan was enabled or new service account created.

Owner approval/account signup/Terms and specific background-key sharing remain necessary. An asynchronous question was sent. No consent was inferred from silence. Do not read auth caches, paste secrets into chat, remove the endpoint authentication or add unauthenticated polling as a workaround. Keep legacy publishing/Story/DM queues isolated when activating comments-only delivery.

## DM boundary and proposed alternative

First-50-likers unsolicited DMs are not implemented or queued. Meta's official Send API collection requires the recipient to have messaged the professional account: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api . The separate documented comment-private-reply route is not equivalent to arbitrary liker messaging and is not implemented here.

Asked whether the user wants the first 50 eligible Instagram users who explicitly DM THANKS to receive one approved thank-you/follow message instead. This alternative is awaiting the user's reply; it has not been built, enabled or sent. It would require actual message permissions, signed webhook receipt, send-time eligibility, a durable 50-recipient cap, recipient/request deduplication and provider-confirmed receipts. Do not reuse a like/follower list or label the proposed alternative first-50-likers delivery.

Suggested exact text, pending approval:
Support ke liye thank you! Main naya food creator hoon - content pasand aaye toh TASTE & DARE ko follow kar sakte ho.

## Status

No source, deployment flags, security/account settings, connection permissions, policies or public delivery state changed in this check. Only the requested live comment sync and these local operator documents changed. No purchase, paid call, public test comment, new monitoring automation or claim of automatic operation was made. Live screenshot evidence: creatorcrew-reply-activation-status.png in the visualization folder.

