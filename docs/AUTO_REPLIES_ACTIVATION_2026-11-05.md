# Automatic public replies - live activation, 5 November 2026 (IST)

## Result

Automatic PUBLIC replies are enabled and saved on all 11 published project records currently listed in the TASTE & DARE CreatorCrew workspace. Each policy was revisited through the authenticated Engage UI and checked for both Enabled for this video / Pause auto replies and Simple thank-you templates included / no model calls. Private, unpublished and test-only projects were not enabled. The four supported destinations are YouTube, Instagram, Facebook and Threads, wherever the project has a confirmed linked publication. This does not claim coverage of native platform posts that have never been linked to CreatorCrew.

The free background job is active. One genuine new automatic Instagram reply is provider-confirmed. Fresh writes on all four providers are NOT claimed: their no-comment or held-for-review checks are different from successful reply delivery.

## Actual background evidence

- Existing cron-job.org job 8793405 was reused; no duplicate job was created.
- Job: https://console.cron-job.org/jobs/8793405/history
- Destination: GET https://creatorcrew-studio.vercel.app/api/automation/comments/tick
- Schedule: every two minutes; response-body saving OFF.
- The user manually supplied the approved channel-specific Authorization value. No credential is in this report or local QA evidence.
- The connection test returned 200 with accepted=true and scope=comments_only.
- CreatorCrew separately displayed Background checks verified / Comment worker completion verified, initially completedAt 2026-11-04T18:55:37.977Z (5 November 00:25:37 IST).
- A real scheduled execution at 00:28:16 IST, scheduled for 00:28:00 IST, was Successful / 200 OK. Later history also showed repeated successful scheduled runs, including 07:34:16 IST for the 07:34:00 schedule. These are scheduled executions, not only the manual test.

The worker rotates through project/platform checks. A two-minute scheduler interval does NOT mean every platform on every video is inspected every two minutes. With 11 projects, a project can wait approximately 22 minutes for a turn and four-destination coverage can take approximately 88 minutes, plus provider/runtime delays. Freshly enabled sources can show Not run yet until their turn. This is a known polling latency limit, not an immediate-response guarantee.

## Genuine new automatic delivery

Project: b9c570bf-19b8-4860-a572-58d87e985fdb
Video: Bhukh Lagte Hi Dil Ka DJ Chalu! | Foodie Mood
Instagram original: https://www.instagram.com/reel/DfM9N56Grsu/

The real flame-emoji comment from isha_gangawane received:

Shukriya! 🩶🙌

The saved comment became Provider-Confirmed Reply, its edit controls became disabled / Reply posted, and the automatic-reply counter showed 1 provider-confirmed Instagram reply. This was produced by the background worker; no manual Post this reply action or public test comment was used. The other simple/ambiguous comments remained for review rather than being sent invented answers.

Channel Intro's six and Grey's five existing confirmed replies are historical totals. They are NOT counted as new deliveries from this activation.

## All saved policies verified

| Project ID | Published record | Saved public rules |
|---|---|---|
| b9c570bf-19b8-4860-a572-58d87e985fdb | Foodie Mood | Enabled; no-model simple thanks |
| d991972d-94b0-4b35-bc40-df7efe69cb45 | Thane Chicken Feast - social destinations | Enabled; no-model simple thanks |
| 1a5bd0f3-8952-4c39-ac5d-fea91a90c71c | Thane Chicken Feast - YouTube 4K | Enabled; no-model simple thanks |
| 63e157ff-6dbb-4614-b62c-020ab625688f | Thecha Noodles | Enabled; no-model simple thanks |
| d6303895-51a3-4157-8630-bb56aa5f2d1e | GREY food / Thane | Enabled; no-model simple thanks |
| 5c9308df-f71d-435e-be67-e7a055ecb465 | Channel Intro | Enabled; existing policy updated to no-model simple thanks |
| a91c0463-77f1-4b43-bb09-58a2db0dea66 | Day 4 BLUE | Enabled; no-model simple thanks |
| c6813ed9-434a-4593-832c-080b86e5aca3 | Yellow chicken | Enabled; no-model simple thanks |
| eed57f5d-bba3-4ea5-b4c5-f7177efb8ee4 | Day 2 / Fried Ice Cream | Enabled; no-model simple thanks |
| fa691c84-7c47-4225-927d-4fb8146cef80 | Day 3 RED | Enabled; no-model simple thanks |
| 8a61bb22-a8df-4559-a795-43599f5c0d48 | Day 5 + 6 / Movie | Enabled; no-model simple thanks |

These are 11 project records, not necessarily 11 unique source edits: the Chicken Feast has separate social and YouTube-4K records.

## What will and will not be sent

- Policies explicitly included eligible existing comments from the preceding seven days at enablement. Older comments are not backfilled. New eligible comments remain covered as polling continues.
- Clearly positive short comments use the narrow deterministic thank-you rules. Exact simple episode-link requests can use provider-confirmed links. Location answers require that video's separately approved venue facts.
- Unclear text, complex questions, complaints, sensitive material, unsupported promises and existing/uncertain deliveries stay for review. The system does not promise to answer every comment.
- Creator comments are excluded. Existing replies are checked before sending; durable claims prevent blind duplication.
- Maximum 20 public replies per project per rolling 24 hours and at most three sends per public worker turn. Template repetition limits can hold further appreciation replies.
- Paid API/model drafting remains OFF. Subscription mode did not trigger an API fallback.
- The first-50 private-commenter thank-you campaign remains OFF; automatic Stories and requested-link DMs remain OFF. Likes alone do not authorize a DM. This activation is for public automatic replies.

## Current provider checks and limits

Read-only automatic checks on the BLUE and Channel Intro records showed successful comment retrieval on YouTube, Instagram, Facebook and Threads. Examples on BLUE: YouTube checked 2026-11-05 01:40 UTC with zero comments; Instagram 01:54 UTC with an older ineligible comment; Facebook 02:08 UTC with zero comments; Threads 01:26 UTC with zero comments. No invented test interaction was created to obtain a write receipt.

Some newest enabled records still showed Not run yet on their initial verification. The existing scheduled worker will reach them in rotation. A record with only a YouTube publication does not gain Instagram/Facebook/Threads coverage merely because the generic status card lists those providers. Future uploads still need their own per-video policy approval; no channel-wide future-post default was silently added.

## Release and safeguards

This activation changed saved settings, not application source. No new deployment was needed. Production remains https://creatorcrew-studio.vercel.app on dpl_9NELGv4TttXyXkJoK9cas9VTZYvh. The prior code release had 1,114 passing offline tests, six live tests skipped, a passing typecheck/build and 56/56 anonymous production checks; those results are historical build evidence, not substitutes for today's live activation evidence.

The restricted scheduler credential cannot start publishing, Stories, legacy message queues, other channels or model requests. Protected Vercel secrets were not exported or changed. No purchase, paid request, public post, Story, DM, permission expansion, security-setting change or unrelated file/media access occurred. This is not whole-site production-ready sign-off.

## Pause and recovery

Use Pause auto replies on an individual video's Engage page to stop its public policy. Disable cron-job.org job 8793405 to stop this channel's recurring checks. Keep uncertain provider deliveries for manual review; never blindly resend them. Do not unpause old global publishing/message queues.
