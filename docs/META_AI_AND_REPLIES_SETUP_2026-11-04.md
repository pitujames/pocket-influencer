# Meta AI and automatic comments — operator handoff

## What is and is not connected

The Companion supports a user-selected Gemini or Meta AI tab. CreatorCrew prepares a channel/project-bound brief; the user pastes and sends in the assistant, then returns only the selected answer. No automatic Meta AI requests, dashboard scraping, cookie reads, account switching or login/permission handling occurs.

Official native Meta AI Connectors remain limited early access, not a generally available connection. Meta requires developer-preview selection and OAuth account linking: https://dev.meta.ai/products/connectors . The present Companion workflow is not that native connector. No application, OAuth grant or account permission was submitted. Native analytics availability must be verified separately for the actual account and each platform.

A returned learning report records assistant, requested account and period, and is explicitly unverified by CreatorCrew. Provider snapshots are never overwritten. Observations feed future ideas as a creator-selected lesson. The task asks for source account, dates, metric definitions, source links, evidence vs hypotheses, unavailable data and one measurable experiment.

## Comment-only background setup — still requires owner activation

Code supports CREATOR_AUTOMATION_MODE=comments_only. In that mode the runner processes only newly opted-in auto_reply_policy records with deliveryScope=comments_v1. It never drains old publications, Stories, DMs or reply delivery-test queues and never calls a model API. The emergency CREATOR_AUTOMATION_PAUSED=true still blocks everything. A recent completed heartbeat with scope=comments_only is required before enabling a new video policy. Comment-only health does not unlock scheduled publishing.

No new scheduler, secret or account has been created. The current recurring scheduler is unverified/disconnected. There are no production reply receipts from this change. A safe setup must be completed by the owner:

1. Sign in to an approved free scheduler. cron-job.org officially offers free minutely jobs and custom headers: https://cron-job.org/en/ . The owner must review any account Terms and permission/secret sharing; never post the secret in chat.
2. Configure GET https://creatorcrew-studio.vercel.app/api/automation/tick every two minutes, with Authorization: Bearer <existing CREATOR_AUTOMATION_SECRET>. The operator enters the existing secret directly in the service, not in code, a URL, a report or a public page. Do not create a duplicate legacy scheduler.
3. Confirm the deployment mode is comments_only and inspect old queues without retrying them. Only after explicit operator approval, change CREATOR_AUTOMATION_PAUSED to false while keeping Story/DM/editor flags false. Never remove comments_only to make the UI green.
4. Run one tick. HTTP accepted=true proves only dispatch. Wait for completed heartbeat scope=comments_only; inspect Engage to confirm actual worker health.
5. On the selected current video, opt into the exact location/link rules and optional simple thank-you templates. Old policies are not automatically upgraded. Questions, mixed sentiment, personal data, complaints and ambiguous comments stay for review.
6. Verify one genuine eligible viewer comment through its provider receipt, without creating public test spam. No blind retries after uncertain delivery. Maximum three sends per worker turn and twenty claimed/uncertain/completed replies per rolling 24 hours per video. Pause a video or set the emergency flag immediately if anything is wrong.

The model-free thank-you classifier recognizes only a narrow set of positive short phrases/emojis. It uses a small non-repeating template set; after that set is used, additional comments stay for review. Unknown languages/mixed sentiment and creator-edited drafts are not guessed or overwritten. It is intentionally not a general automatic answer generator.

## First 50 likes → unsolicited thank-you DM

Not implemented or queued. A like alone is not documented messaging eligibility. Meta's official Instagram Send API collection requires a user-initiated message: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api . The requested-link messaging flow remains a separate, disabled permission/window-checked feature. No liker list is scraped, no follower list is used and no bulk DM is sent. A future requested thank-you campaign would require eligible user-initiated requests and its own precise approval and send-time checks; it cannot be sold as first-50-likers automation.

## Access blockers

The automatic approval reviewer denied browser connector access to authenticated www.meta.ai during this work because a private-account access grant was not explicit. It also previously denied authenticated creatorcrew-studio.vercel.app access. No workaround or retry was used. Live account analysis and live reply-write acceptance cannot be claimed until the specific human grants arrive.

The Foodie Mood 48-hour monitor was deleted after its absolute deadline. Zero public automatic replies were verified by that monitor. Its four publication receipts remain unchanged; never republish.
