# Release review rollout and operator guide

Current update, 25 October 2026: [P1/P2 repairs and live evidence](P1_P2_RESUMED_2026-10-25.md) supersede the release identity/status below. Background automation is explicitly paused, automatic Story/DM flags are off, and the hosted runtime still needs its managed security patch. The worker health probe now includes persistent main-post failures and stale delivery attempts, not only last-24-hour job counts. Do not use the older heartbeat-only monitoring description as the current implementation.

Current status, 23 October 2026: the updated app is live; automatic Story and requested-link DM flags remain false. See [the verified deployment report](DEPLOYMENT_REPORT_2026-10-23.md) for actual checks, limitations and the known rollback target. Isolated provider acceptance below remains pending.

## Source and isolation

Implementation is in `C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW`, copied from the working source at `D:\CREATOR CREW`. The original checkout (including its extensive pre-existing changes) was preserved. Production secrets, `.git`, `.vercel`, `.next`, and caches were not copied. Dependencies were copied locally to avoid an unreviewed upgrade. Compare this source with the production commit before any deployment; local source provenance does not prove deployment parity.

## Interfaces and compatibility

- `MasterPlan.audienceStrategy` is optional for older artifacts. New story generation requests watch/save/share reasoning and one experiment; edited plans request updated reasoning.
- Reviewed `publish_copy` artifacts now set `releaseReviewRequired`. New plans with audience strategy also require a release approval. Older approved records remain readable and existing publications remain locked.
- Optional `PlatformPackage.people` contains confirmed caption mentions, Instagram person tags and collaboration fields. Unsupported tags and collaboration invitations are rejected rather than silently treated as real tags. Do collaboration invitations natively.
- `release_approval` artifacts bind source/video/copy IDs, canonical content fingerprint, destination Story choices, private asset paths and approval time. `story_asset` artifacts bind uploaded JPEGs to the same source and copy. Approval is optimistic and serialized on the owned project.
- Jobs: `release_story`, `requested_link_dm`, `release_dm_policy`. Existing artifacts/jobs tables support these; no SQL migration or destructive backfill is required. Delivery history and receipts live in job output. A creator marking a manual Story complete is not a provider confirmation.
- `POST /api/story-upload`: signed private JPEG upload, owner and current approved-copy checks; completion deduplicates callback paths. `GET /api/story-asset?project=<uuid>&job=<uuid>`: owner-authorized private asset stream.
- `GET/POST /api/webhooks/instagram`: challenge verification and raw-body HMAC authentication. Only recognized inbound LINK requests are queued. The current behavior explicitly returns the latest live Instagram episode for the connected account. Requests received before approval, own messages, echoes, malformed/expired messages and ambiguous accounts are ignored. One follower/episode receipt prevents duplicate deliveries.
- Provider calls recheck permission, current approval, recipient window, and opt-in. No automatic follower broadcast. Pause/resume is available per approved release. An interrupted send is held for review; failed jobs do not silently retry.

## Preview setup

1. Deploy to a preview Vercel project with an isolated DB and Blob store. Configure preview auth URLs and test platform app/accounts. Do not attach the production scheduler or production OAuth credentials.
2. Set a random `CREATOR_AUTOMATION_SECRET` (at least 32 characters). An external authenticated scheduler must call `/api/automation/tick`; merely deploying does not create a schedule. Existing heartbeat UI must show healthy before relying on automatic delivery.
3. Keep `CREATOR_ENABLE_STORY_PUBLISHING=false` and `CREATOR_ENABLE_REQUESTED_DMS=false` initially. Assets and manual Story previews remain usable.
4. For Story acceptance, verify current Meta API account eligibility and permissions. Instagram automation conservatively requires a BUSINESS identity; Facebook uses Page photo Stories. Native link stickers and reel-reshares have manual handoffs. Enable Story publishing only after an approved private/test-account provider test confirms the documented response shape.
5. For messaging acceptance, configure `INSTAGRAM_APP_SECRET`, a random `INSTAGRAM_WEBHOOK_VERIFY_TOKEN`, Meta webhook verification and message subscriptions. Confirm app review and `instagram_business_manage_messages`. Enable the DM flag only after an eligible tester sends LINK. Repeated events must yield one delivery. Pause must stop queued replies. No bulk DMs.
6. In local development, `$env:CREATOR_LOCAL_PREVIEW='1'; npm run dev -- --hostname 127.0.0.1` exposes `/dev-preview/release` for visual fixtures. The route is unavailable in production and on Vercel. It is explicitly illustrative and contains no credentials.

## Acceptance and remaining production tests

Use the authorized `CREATORCREW TEST — Full Journey` project (`cc8b947c-ab79-4db3-957f-96f1d3ea13bb`) only for approved production tests. Do not overwrite existing DNA. Public posts, Stories, replies and DMs require approval at send time. AI tests must disclose provider/quota/cost first; no paid test was authorized by this implementation request.

Acceptance: fresh generation with new strategy; private asset transfer/callback; exact confirmed tagging; public publish on each launch platform; manual and automatic Story handoffs; future scheduled YouTube becoming public; safe failure after provider accepts send; permission expiry; duplicate webhooks; two-account ownership isolation; pause/resume; missing versus zero metrics; mobile and keyboard review. Mocked tests do not substitute for provider app approval or native-account confirmation.

## Monitoring and rollback

Run a read-only periodic query over jobs grouped by type/status and check `automation_heartbeat.updated_at`. Alert on stale heartbeat (twice the configured interval), `needs_review`, and processing older than ten minutes. Integrate this query with the deployment owner's monitoring destination; no alert destination is configured in source.

`GET /api/automation/health` accepts the same Bearer secret and returns heartbeat freshness plus release-job counts for the last 24 hours (no recipient details). It returns 503 when the heartbeat is stale or failed/needs-review deliveries exist. The built-in threshold matches the existing 15-minute scheduler-readiness window; configure external alerts to the actual scheduler interval. Connecting an alert destination remains an operator task.

On incident: turn both feature flags off, pause relevant release policies, and inspect original provider posts/messages before unlocking any uncertain delivery. Workers move stale processing jobs to needs_review; they never recreate the reel because its Story failed. Roll back to the previous Vercel deployment after pausing workers. Keep the additive artifact/job rows and private assets for reconciliation; do not delete or run destructive migrations. If rolling back before the release worker existed, new jobs will remain dormant, not delivered.

The original local implementation performed no production deployment or public/provider-cost action. Production deployment and non-delivering verification were subsequently completed on 23 October 2026, as recorded in DEPLOYMENT_REPORT_2026-10-23.md. No credential rotation, paid generation, public post, Story, reply or DM was performed during that verification.
