# CreatorCrew: accounts, APIs and connection map

Private owner report | Verified inventory: 25 October 2026, IST

> **Pre-consolidation snapshot.** Vercel Primary and both Google project Owner states have since changed. See [the 26 October ownership update](OWNER_CONSOLIDATION_2026-10-26.md) for current verified control and remaining gates. The original inventory PDF has not been regenerated.

## 1. Sabse pehle: kya kahan hai?

CreatorCrew ek website hai, lekin uske peeche alag services hain. **Website Vercel par chalti hai; Google Cloud par website host hone ka evidence nahi mila.** Google services AI, sign-in, YouTube aur place research ke liye use hoti hain.

<!-- CONNECTION_MAP -->

| Kaam | Verified service / identity |
| --- | --- |
| Website aur server | Vercel project **creatorcrew-studio**, workspace **pitujames** |
| Vercel signed-in account | **pitujames007@gmail.com** |
| Saved projects aur app records | Neon database resource **creatorcrew-db** |
| Uploaded videos aur artwork | Vercel Blob store **creatorcrew-media** |
| Active AI | Google Gemini, project **gen-lang-client-0933909684** |
| AI Studio signed-in account | **tasteanddare@gmail.com** |
| Social identity | **TASTE & DARE / tasteanddare** |

**Sabse important distinction:** Vercel login aur Gemini login alag emails par hain. YouTube ke original Google Cloud OAuth project ka owner abhi confirm nahi hai. Use Gemini project ke barabar mat samajhna.

**Reading key:** Verified = metadata/source/live evidence dekha. Configured = setting/key name present; fresh operation pass nahi maana. Unknown = ownership ya resource detail confirm nahi. Off = jaan-bujhkar disabled. Yeh inventory hai, full production-ready certificate nahi.

<!-- PAGE -->

## 2. Website, source, database aur media

| Component | Kya mila aur kahan manage hoga |
| --- | --- |
| Production website | [creatorcrew-studio.vercel.app](https://creatorcrew-studio.vercel.app/) |
| Hosting dashboard | [Vercel: pitujames / creatorcrew-studio](https://vercel.com/pitujames/creatorcrew-studio). Team plan label: **Hobby**, freshly read from Vercel. This is not a usage/billing audit. |
| Current active source folder | C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW |
| Application stack | Next.js 16.4.1, React 19.3.0, TypeScript; Node family 24.x. Frontend aur server routes isi project mein hain. |
| Database | **Neon / PostgreSQL**, connected Vercel resource **creatorcrew-db**; integration status Available. App uses Drizzle and DATABASE_URL. |
| Database contains | Users/sessions, Channel DNA, projects, plans, evidence, encrypted provider credentials, comments, metrics, releases and delivery jobs. |
| File storage | **Vercel Blob: creatorcrew-media**, store ID **store_IvtJLsBmAafmCbo2**, region **iad1**. Project link and Available status freshly verified. Source uses private media access. |
| File storage contains | Uploaded final videos, Story assets and covers. Media storage is separate from social platforms' published copies. |

### Current production identity

- Vercel project ID: **prj_q4pMRnLPint1PQcBLq983rEDJOAx**.
- Active deployment ID: **dpl_5PFX2ScpTT1L8CWHahzo9v5gTwgr**; freshly matched in project metadata.
- [Exact deployment address](https://creatorcrew-studio-8uvdy0ney-pitujames.vercel.app). This identifies a build; it is not a separate app/account.
- Vercel project metadata shows **no linked Git repository**. This folder also has no Git repository. A separate GitHub repository elsewhere has not been ruled out; none was identified here.
- The older D:\CREATOR CREW path is historical context, not the source inspected/deployed for this inventory. It was not accessed for this report.

### Still unknown

Neon console owner email, underlying Neon project ID/region/plan, managed backup coverage and restore acceptance are not verified. Open the existing **creatorcrew-db** integration from Vercel to identify it; do not create a replacement database. A separate preview database has not been proven. Shared environment labels are not proof of isolation.

<!-- PAGE -->

## 3. Google ke chaar alag roles

### A. Gemini AI - ideas, plans, copy and learning

- Dashboard: [Google AI Studio Projects](https://aistudio.google.com/projects).
- Signed-in account: **tasteanddare@gmail.com**; project name **Default Gemini Project**; project ID **gen-lang-client-0933909684**.
- Saved active key label: **youtube brain**. Masked metadata matched the saved CreatorCrew connection; no key value is reproduced here.
- Active saved model: **gemini-3.5-flash-lite**. AI Studio showed **Free tier / Set up billing**, not activated paid tier. A consumer PRO badge does not establish API billing status.
- Key is saved encrypted in CreatorCrew's database via **AI Brain**, not as GOOGLE_CLIENT_SECRET in Vercel. Fresh useful generation was not run for this report.
- Another key label, **Default Gemini API Key**, was visible in that project. It is not evidence that CreatorCrew uses both keys.

### B. Google sign-in and YouTube account access - OAuth

- Website sign-in uses **GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET** in Vercel. YouTube token refresh uses the same app credentials.
- Google login grants identity access; additional YouTube consent grants channel read/upload/comment/analytics permissions. A Gemini API key does not grant those permissions.
- Previously observed OAuth client prefix points to Cloud project number **680103195298**. **This is an identification lead, not verified ownership or the project name.**
- [Original YouTube Analytics setup target](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=680103195298) stopped at Google Cloud Terms for the signed-in account. The route also points toward MFA setup; later security steps were not reached/completed.
- Last metrics-only check: YouTube basic counts worked; advanced Analytics returned **service_disabled**. A saved permission does not enable a disabled service.

### C. YouTube public discovery - API key

**YOUTUBE_API_KEY** is configured in Vercel. Research uses it for discovery; source can also use eligible user OAuth access. Its owning Cloud project/account and key restrictions remain unknown. Do not assume it belongs to the Gemini project.

### D. Google Places - local venue evidence

**GOOGLE_PLACES_API_KEY** is configured in Vercel. Used for place search, locations, ratings and local context. Source also contains GOOGLE_API_KEY / YOUTUBE_API_KEY fallbacks, but that does not prove the actual keys are shared. Owning project, billing and restrictions remain unknown. Places usage is not automatically free because Gemini is Free tier.

**Rule:** Sign in to the original owner project before changing Google setup. Do not create a new Cloud project or enable billing just to make an error disappear. No Terms, MFA, API, billing or permissions were changed for this report.

<!-- PAGE -->

## 4. Social platforms: account vs developer app

Social profile tumhara public identity hai. Developer app provider ki permission configuration hai. Dono alag cheezein hain; connected profile se developer-app owner prove nahi hota.

| Platform | Account and latest known connection |
| --- | --- |
| YouTube | **TASTE & DARE**, channel **UCFs3_HsjKCJ81gB_GdA7afQ**. [Channel](https://www.youtube.com/channel/UCFs3_HsjKCJ81gB_GdA7afQ). Uses Google OAuth above. Advanced Analytics service remains blocked. |
| Instagram | **tasteanddare**. [Profile](https://www.instagram.com/tasteanddare/). INSTAGRAM_APP_ID / INSTAGRAM_APP_SECRET configured. Saved publish/message permissions present; not blanket proof every operation works. |
| Facebook | **TASTE & DARE Page** connected. FACEBOOK_APP_ID / FACEBOOK_APP_SECRET configured. Exact Page ID and developer-app ownership not verified in this inventory. |
| Threads | **tasteanddare** connected. [Profile](https://www.threads.com/@tasteanddare). THREADS_APP_ID / THREADS_APP_SECRET configured. |
| Pinterest | Not connected; app credentials missing from inspected production configuration. Adapter code alone is not an active integration. |
| Snapchat | Not connected; app credentials missing. Current publishing is a manual handoff, not automatic Snapchat delivery. |
| X | No connected user OAuth account/client credentials. X_BEARER_TOKEN exists for a separate gated research path; this does not enable posting or prove paid credits. |

### Meta developer setup

Instagram, Facebook and Threads integrations are configured with their respective app credential names. Inspect the existing apps in [Meta for Developers](https://developers.facebook.com/apps/) to establish app IDs, business ownership, owner login and review status. **It has not been proven that they are one shared app or owned by one email.**

### Story and requested-link DM acceptance

- Latest Instagram read-only preflight: account identity matched, but required business identity was not confirmed for this app's conservative automatic-Story adapter.
- This app's **messages subscription was not found**; webhook verification configuration is incomplete.
- Automatic Story publishing and requested-link DMs are **off**. Prepared manual Story handoff remains separate. A printed URL is not a clickable sticker.
- No DM-all-followers feature is approved. Requested-link replies must respect eligibility, approved content and messaging-window rules at send time.

Connection observations above come from the 25 October live review. This report did not send any public post, reply, Story or DM, or test a new provider grant.

<!-- PAGE -->

## 5. Radar / research: sab sources equally ready nahi hain

Source registry mein 12 integrations hain. Code mein source hona, credentials configured hona aur fresh useful evidence milna teen alag states hain.

| Source | Purpose and present evidence |
| --- | --- |
| YouTube | Public discovery/search; API key configured, OAuth option exists. No fresh research run in this inventory. |
| Google Places | Local venues and location context; key configured. Billing/restrictions and no-cost eligibility not verified. |
| GDELT | Open news/event research; source calls GDELT endpoint without an app API key. Availability and relevance can vary. |
| Wikipedia / Wikimedia | Context and page-view signals; source does not require a saved API key. Not proof of a current social trend. |
| Google Trends | **Placeholder, not a working Trends feed.** No enabled key/flag in inspected configuration; source search returns no results pending endpoint verification. |
| Reddit | OAuth client credentials required but absent in inspected production configuration. Not an active verified source. |
| Instagram | Connected-account research, subject to granted scopes and provider eligibility; not unrestricted Instagram search. |
| Facebook | Connected Page data/research, subject to permissions; not unrestricted public Facebook access. |
| Threads | Connected-account search/research capabilities, subject to permissions and current provider acceptance. |
| Pinterest | Code exists; no connected account/developer setup verified. |
| Snapchat | Code exists; public-profile/partner access cannot be assumed from basic OAuth. No connected account. |
| X | Bearer token configured. Public search is separately gated behind X_API_CREDITS_ENABLED; enabled credits not verified. No requests run. |

### Other AI integrations

CreatorCrew currently exposes Gemini and OpenAI in its public AI Brain UI. **OpenAI gpt-4o-mini** was saved but inactive; its provider project, owner and balance were not verified. It was not selected or tested.

Source also has adapters for Anthropic, OpenRouter, Groq, Mistral, DeepSeek and xAI. These are **code support, not evidence of created accounts, saved keys, active subscriptions or running connections**. Do not purchase or connect them just because a dependency exists.

**Research quality rule:** Places ratings, Wikipedia interest or a news mention are evidence ingredients, not proof that a reel will trend. Source freshness and relevance still need review.

<!-- PAGE -->

## 6. Keys aur permissions kahan saved hain?

Only setting names are listed below. **No passwords, API key values, tokens, database connection strings or key suffixes are included.** IDs used elsewhere are resource identifiers, not login secrets. Keep this owner report private anyway.

| Storage location | What belongs there |
| --- | --- |
| Vercel project Environment Variables | Server configuration, developer-app credentials, database/Blob access and internal security secrets. |
| CreatorCrew database: ai_connections | Per-user Gemini/OpenAI saved API keys, encrypted; model and active provider metadata. Manage through AI Brain. |
| CreatorCrew database: account | Google OAuth account/tokens and granted scopes. Source has encrypted token columns with legacy-format handling; this is not a full stored-row audit. |
| CreatorCrew database: platform_connections | Per-channel social account IDs, granted scopes and encrypted token payloads. Manage through Accounts. |

### Production setting register: names only

| Purpose | Names observed in Vercel project configuration |
| --- | --- |
| Google sign-in / YouTube OAuth | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET |
| Research | YOUTUBE_API_KEY, GOOGLE_PLACES_API_KEY, X_BEARER_TOKEN |
| Meta developer apps | FACEBOOK_APP_ID, FACEBOOK_APP_SECRET; INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET; THREADS_APP_ID, THREADS_APP_SECRET |
| App identity / security | BETTER_AUTH_URL, BETTER_AUTH_SECRET, ENCRYPTION_KEY |
| Media / background endpoint | BLOB_READ_WRITE_TOKEN, CREATOR_AUTOMATION_SECRET |
| Database runtime | DATABASE_URL; NEON_PROJECT_ID is also present as integration metadata. |

Additional generated database aliases observed: **DATABASE_URL_UNPOOLED, POSTGRES_URL, POSTGRES_URL_NO_SSL, POSTGRES_PRISMA_URL, POSTGRES_URL_NON_POOLING, POSTGRES_HOST, POSTGRES_DATABASE, POSTGRES_USER, POSTGRES_PASSWORD, PGHOST, PGHOST_UNPOOLED, PGDATABASE, PGUSER, PGPASSWORD**. These names do not prove multiple databases; the app's runtime reader uses DATABASE_URL.

**Do not casually reset ENCRYPTION_KEY.** The app uses it for AES-256-GCM encryption; losing it can make saved provider credentials unreadable. BETTER_AUTH_SECRET is the app session secret, not your Google password. CREATOR_AUTOMATION_SECRET protects the worker endpoint; it is not an AI key or proof a scheduler exists.

Some settings are assigned to Production, Preview and Development. That does not prove they point to separate safe resources. Deployment-specific feature overrides can also differ from the project-level list; see the next page.

<!-- PAGE -->

## 7. Automation, reliability and cost boundaries

### What runs in CreatorCrew, not in a separate AI cloud

Planning specialists, publishing orchestration, engagement processing and Learn coordination are application code. They use saved data and the selected provider. Agent/team names do not mean separate Google Cloud servers or separate paid AI accounts were created.

Background work is stored in database jobs. The protected endpoint is **/api/automation/tick** on the CreatorCrew domain. An external timer must call it; deploying a route or saving its secret does not create that timer.

| Item | Current evidence / limitation |
| --- | --- |
| Background worker | **Paused**: CREATOR_AUTOMATION_PAUSED=true in the known active deployment. Do not run a tick merely to turn a light green. |
| New Story / DM switches | **Off**: CREATOR_ENABLE_STORY_PUBLISHING=false and CREATOR_ENABLE_REQUESTED_DMS=false in the known active deployment. |
| External scheduler | Provider/account and a completed fresh end-to-end run are not verified. Older setup notes mention cron-job.org as an option, not proof of an existing account. |
| Failure visibility | Last live private health review showed 0 flagged main posts and 2 delivery jobs needing review. That is a dated snapshot, not a fresh queue count for this report. |
| Alerts | An actively delivered external alert destination is not verified. |
| Backups / isolation | Managed production restore, media restore and genuinely isolated preview resources remain unverified. Synthetic tests do not prove these. |
| Hosted runtime | Last observed running server: Node 24.21.0 / bundled Undici 7.29.1. Earlier security review required a newer patch baseline. A 24.x project setting does not prove the deployed patch. No runtime re-test was run for this inventory. |

### Money: what we know, what we do not

- **No paid AI generation, research query, ad, subscription, upgrade or provider send was run for this report.** Work was read-only metadata/source review plus local report creation.
- Vercel team label is Hobby. This is not proof that every connected service has zero billing exposure.
- Gemini project displayed Free tier. Saved keys, free limits, provider acceptance and useful output are separate questions; remaining current quota was not calculated from a historical peak screen.
- Places, paid research, other AI providers, storage growth and platform-specific credits require their own cost checks. No billing was enabled and no provider was switched.

**Bottom line:** This report explains the connections. It deliberately does not certify every connected function, all costs or full production readiness.

<!-- PAGE -->

## 8. Kahan jana hai jab kuch manage karna ho?

| Need | Correct starting place |
| --- | --- |
| Website, deployment, server settings | [Vercel project](https://vercel.com/pitujames/creatorcrew-studio), signed in as pitujames007@gmail.com. Environment Variables, Deployments and Storage/Integrations are separate sections. |
| Database and media store | From the same Vercel project, open existing **creatorcrew-db** (Neon) and **creatorcrew-media** (Blob). Do not create duplicates. |
| Active AI connection | [CreatorCrew AI Brain](https://creatorcrew-studio.vercel.app/settings/brain). Shows the saved provider/model; do not reveal the key. |
| Gemini project / keys | [AI Studio Projects](https://aistudio.google.com/projects), tasteanddare@gmail.com, project gen-lang-client-0933909684. |
| Gemini usage / limits | [Selected project's rate-limit view](https://aistudio.google.com/rate-limit?timeRange=last-28-days&project=gen-lang-client-0933909684). Selected range and reporting delay matter. |
| Google OAuth and YouTube Analytics | [Original Cloud setup target](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com?project=680103195298). First establish original project owner and terms/security access. |
| Social account connections | [CreatorCrew Accounts](https://creatorcrew-studio.vercel.app/accounts). This is not the same as provider developer-app management. |
| Meta apps / permissions | [Meta for Developers apps](https://developers.facebook.com/apps/), using the actual app owner account; owner still unknown. |
| Operational status | [Private workspace health](https://creatorcrew-studio.vercel.app/settings/readiness). Sign-in required; it reports evidence, not automatic repair. |

### Return URLs to keep consistent

Base domain for all URLs below: **https://creatorcrew-studio.vercel.app**.

| Connection | Registered-route target in source |
| --- | --- |
| Google sign-in / YouTube | /api/auth/callback/google |
| Instagram | /api/connect/instagram/callback |
| Facebook | /api/connect/facebook/callback |
| Threads | /api/connect/threads/callback |
| Future Pinterest / Snapchat / X | /api/connect/pinterest/callback; /api/connect/snapchat/callback; /api/connect/x/callback |
| Instagram event webhook | /api/webhooks/instagram |

These are the app's route targets, **not proof every developer console has the correct URL registered**. Webhook verification/subscription is still incomplete. Never paste a secret or token into a URL.

<!-- PAGE -->

## 9. Missing ownership details: exactly kya chahiye?

Report banane ke liye tumse koi password ya API key nahi chahiye tha. Remaining ownership map complete karne ke liye bas existing dashboards mein correct signed-in account identify karna hoga.

| Open question | Evidence needed, without sharing secrets |
| --- | --- |
| Original Google OAuth project | Correct owner account, project name/ID and confirmation that project number 680103195298 belongs to the intended CreatorCrew app. Do not substitute the Gemini project. |
| YouTube research / Places keys | In their existing Cloud credentials pages, identify key display names, owning project and allowed API/application restrictions. Do not copy key values into chat. |
| Meta developer apps | Existing app names/IDs, owner/business account, role access and review/subscription status. The connected social handles alone do not answer this. |
| Neon ownership | Open creatorcrew-db via Vercel; record actual Neon owner login/project/region/plan and backup coverage. No database password is needed in the report. |
| OpenAI inactive connection | Provider owner/project and billing status, only if this connection will be retained. No test or automatic switch is needed. |
| Scheduler / alerting | Existing timer service/account, configured destination and recent successful completion/alert evidence; if absent, record Not set up rather than inventing a provider. |
| Source recovery | Whether a separate private remote repository exists. Current Vercel project has no Git link; a recoverable source/versioning process still needs confirmation. |

### Recommended order - not actions taken

1. Keep one owner register: service, login email, project/resource ID, purpose, recovery owner and dashboard link. Store passwords/recovery codes separately in a password manager, not this report.
2. Establish the original Google Cloud owner, then inspect the intended API setup. The owner personally handles Terms, MFA and any consent; passwords/OTPs stay out of chat.
3. Identify Meta app ownership and the existing Neon project. Keep disabled automation off while unresolved delivery and eligibility checks remain.
4. Check key restrictions, backup/restore, preview isolation and provider-specific cost exposure before enabling new automation or making public-ready claims.

### Evidence and scope

Fresh read-only checks for this inventory: Vercel project and production target; linked Neon resource; linked Blob store; signed-in Vercel identity; team plan label; environment names; current source contracts. Google/AI and signed-in social observations are the same-day checks recorded in **GOOGLE_ACCOUNT_VERIFICATION_2026-10-25.md** and **P1_P2_RESUMED_2026-10-25.md**, with evidence images alongside them.

Source references: **.vercel/project.json; package.json; src/auth.ts; src/db/client.ts; src/db/schema.ts; src/lib/crypto.ts; src/app/actions/brain.ts; src/integrations/google.ts; src/integrations/oauth.ts; src/research/registry.ts; src/research/youtube.ts; src/research/public.ts; src/research/open-web.ts.** All are inside the inspected CreatorCrew folder.

No application code, deployment, provider setting, permission, Terms, MFA or billing change was made. No secret values were exported. Unknowns are intentionally labelled rather than guessed.
