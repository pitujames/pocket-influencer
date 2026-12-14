# Direct-upload publishing and background engagement

## Creator flow

`/edit?mode=direct` creates a project with a `direct_upload_brief`, not a fake approved master plan. The finished private video is bound to that exact source. Publish can generate platform copy from the description and DNA (not from visual analysis of the video). Creators can instead edit starter text manually. Saving explicitly approves the copy for the current source and video. Existing approved team plans continue through the same delivery adapters.

YouTube supports native scheduling. Instagram, Facebook and Threads support the application queue below. Pinterest uses the existing board-and-cover publishing adapter; Snapchat remains manual export. API/account permissions still apply. No external post/reply was made as part of implementation tests.

## Free scheduler setup — production owner only

Use https://cron-job.org/en/ (free scheduled HTTP requests with custom headers). Account creation and accepting its terms must be completed by the owner.

1. Generate a random secret (at least 32 characters). Save it as the **Production** Vercel environment variable `CREATOR_AUTOMATION_SECRET` for `pitujames/creatorcrew-studio`. Do not put it in Git, a URL, the browser app's public settings or chat.
2. Redeploy production so the server receives the environment variable.
3. In cron-job.org create an enabled **GET** job for `https://creatorcrew-studio.vercel.app/api/automation/tick`, every **1 minute**.
4. Add a custom header `Authorization` with value `Bearer <your secret>`. Do not put real API/provider keys here. Keep response logging disabled and enable failure notifications if desired.
5. Run a test: HTTP 200 with `accepted: true` means the authenticated tick was accepted, not that social delivery completed. Refresh Publish: a recent healthy heartbeat unlocks app scheduling and auto-reply opt-in.

The endpoint uses Next.js `after` to continue bounded work after promptly returning. A six-minute lease prevents overlapping workers. Each tick handles one queued destination and one enabled project's comment review (up to three replies). At larger scale this bounded shared runner needs a dedicated queue/worker pool; it is not a high-throughput scheduling SLA.

Schedules run on a tick after the selected instant; provider processing can add delay. Requests more than 30 minutes late fail for creator review, rather than posting at a surprising time. A stale heartbeat disables new schedules; already-queued work stays durable. Cancel is possible while queued; after sending begins, uncertain outcomes require checking the provider, never automatic retries. YouTube native schedules are managed in YouTube Studio.

## Auto-reply policy

Off by default, per project/video, explicitly enabled by its owner. Supported published destinations: YouTube, Instagram, Facebook, Threads, with required reply scopes. BYOK AI classifies only new comments after opt-in; simple high-confidence appreciation may get a short reply. Questions, requests, complaints, sensitive or ambiguous input stay for review. Max three auto replies per tick and twenty total reply attempts per project per UTC day. No claim of guaranteed reach/algorithm boosts. Community replies and failures remain visible in Engage. Pause prevents the next send, but cannot recall a request already dispatched to a provider.

## Safety and data

Source/video/copy revision checks, ownership checks, project locks and existing publication/reply idempotency claims are retained. Copy cannot change after any destination starts delivery. Video replacement invalidates direct copy approval. Actual published posts are never modified by editing local drafts. Disconnected/unapproved platforms do not gain capabilities from the scheduler.

## Remaining live verification

Connect the external scheduler and perform an explicitly approved test with an owner-selected video and destination. Unit tests do not establish real provider acceptance, media compatibility or comment permissions.
