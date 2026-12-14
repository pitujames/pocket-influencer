# Connect your own Pro — implementation and acceptance report

26 October 2026, IST. Scope: CreatorCrew's personal assistant private pilot, not a fresh A-to-Z certification of every social integration.

**Latest checkpoint:** `DEPLOYMENT_HANDOFF_2026-10-26.md` supersedes the historical setup details below. The correct Taste & Dare Pro account and real channel-read/idea generation were verified; full plan saving failed and no test project was saved. Completed changes are now live as `dpl_5wPetWKhFKSCkhNbcViKa8FKUjE3`. Google's current FAQ does not support consumer-account rotation or using the CLI as a worker wrapped in a third-party agent; do not continue that operator route or claim three autonomous Pro workers. The user requested coordinator-only work and a bounded after-reset follow-up, not paid fallback.

## Outcome and honest boundary

Implemented a separate **Connect your own Pro** mode alongside existing **Bring your own API**. The official personal Gemini client performs reasoning; CreatorCrew supplies selected channel context and accepts validated private drafts. It is not a consumer-login-to-shared-API proxy.

**The approved live channel connection works, but the attempted Gemini-host run is blocked by Google's retired consumer-client route.** The user trusted only the isolated folder and completed Google sign-in; the local official client's non-secret account metadata confirms `tasteanddare@gmail.com`. Its MCP manager now reports CreatorCrew connected. The first bounded read-only generation attempt failed during account provisioning with `UNSUPPORTED_CLIENT`, before any idea generation or draft saving. No host-generated acceptance success is claimed.

**Compatibility correction:** Google's newer [consumer-deprecation notice](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals) says personal free, Pro and Ultra usage through Gemini CLI stopped on 18 June 2026. The older Gemini CLI quotas documentation used in the initial design is insufficient and must not be treated as current consumer eligibility proof. Google's [official replacement announcement](https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/) points to Antigravity CLI. Migration and its safety/authorization checks are not yet accepted. The existing deployed setup instructions still need this compatibility correction before further onboarding.

## Your personal model stays personal

- No hard-coded Gemini model, permanent shared account, pooled subscription or global credential was added.
- Each connection binds one existing CreatorCrew user and one owned channel. Even another channel owned by the same user is outside that grant.
- Connection lifetime: seven days; revocable from CreatorCrew. Maximum three active connections per user.
- Only a token hash is persisted server-side. The one-time private file contains the bearer; do not paste it in a model conversation, commit it or share it.
- Pilot admission is an email allowlist, separate from AI model selection and future CreatorCrew pricing.
- Taste & Dare's saved API keys are not deleted or reassigned. An authorized switch deactivates that user's API primary and blocks server AI generation; switching back does not reactivate a key automatically.

## Implemented

1. Settings page at `/settings/assistant`, also linked from AI Brain. Explains exact scopes, expiry, revocation, account ownership and cost boundaries.
2. Channel-only read tools for Channel DNA, recent projects, saved project plans/evidence, comments and metric snapshots. Provider secrets are excluded. No live social sync is implied.
3. Private idea creation, full-plan validation/storage and reply-draft saving. Existing Plan page reads saved results; plans remain unapproved. Published releases and newer editor changes are protected.
4. Request deduplication, stale-DNA and project-revision checks, same-origin connection controls, bearer-only tool access, bounded payloads, sanitized errors and 60 requests/minute/connection.
5. Explicit API-mode barriers in generation leases, connection testing, saved-provider activation and background model replies. Shared database locking fences mode switching against a running API generation. No hidden model repair or research fallback is exposed through connector tools.
6. Local newline-JSON stdio MCP bridge, Gemini extension metadata, workflow skill and official-client launcher. The host performs specialist-role review, not a fabricated claim of independent paid model agents.
7. Official Gemini CLI 0.65.0 installed locally under CreatorCrew. Launcher isolates its workspace/home below `.qa-temp`, removes API-key/cloud-billing environment settings, disables telemetry, excludes source/shell/file tools, and does not suppress folder trust or OAuth consent.
8. Pricing and public distribution remain undecided. No checkout, paid plan, trial, billable meter or new payment provider was activated.

## Verification evidence

| Check | Result | What it proves / does not prove |
| --- | --- | --- |
| Full offline regression | **616 tests across 108 files passed** | Includes personal-client safety tests and real isolated PGlite storage tests. Live/paid tests intentionally excluded; not proof of native Pro acceptance. |
| Targeted connector/storage/automation regression | **93 tests passed** | Ownership, expiry/revoke, duplicate writes, stale/locked plans, safe drafts, rate limits and API-mode fences. Synthetic data only. |
| TypeScript and production build | **Passed** | Latest source compiles; not live OAuth or model delivery proof. |
| Agent skill validation | **Passed** | Skill structure valid, not a quality guarantee. |
| Official client installation | **Version 0.65.0 confirmed** | No Google sign-in or model call implied. |
| Isolated launcher preparation | **Passed** | Files prepared inside CreatorCrew; no model request. |
| Official CLI MCP listing | **Connected after the user trusted only the isolated folder** | Real connector discovery works; not model entitlement proof. |
| Google personal-account authentication | **User-completed success; expected active email confirmed** | No OAuth credential file was read/copied. |
| First read-only host generation attempt | **Failed before generation: `UNSUPPORTED_CLIENT`** | Correct account, current registry client 0.65.0; personal tier no longer served. No plan or project saved. |
| Taste & Dare Gemini web account | **`tasteanddare@gmail.com`, PRO visibly confirmed** | Confirms web account plan, not CLI entitlement/model call acceptance. |
| Local setup UI | **Desktop checked** | Fictional disabled controls. Real mobile-device acceptance not completed. |
| Preview deployment smoke | **34/34 passed** | Anonymous pages/security gates, not signed-in full feature acceptance. |
| Production deployment smoke | **34/34 passed** | Public alias checked after deployment; anonymous access only. |
| Signed-in live setup page | **Approved TASTE & DARE grant created and persisted after refresh** | Subscription mode active; server AI generation blocked. No public send authorized. |
| Real stdio MCP live check | **Passed** | Protocol initialization, tool list and channel status confirmed against production, using the private file without exposing it. No model or write operation. |

Screenshots: `qa-connect-own-pro-local-2026-10-26.png`, `qa-gemini-own-pro-2026-10-26.png`, `qa-connect-own-pro-live-consent-2026-10-26.png`, `qa-connect-own-pro-active-2026-10-26.png`.

## Deployment

- Tested preview: `https://creatorcrew-studio-oobc4ybpy-pitujames.vercel.app`.
- Preview deployment: `dpl_FvsCQPgHnQTyGtpobFrWM18atvzN` (READY).
- New compatibility-correction preview: `https://creatorcrew-studio-jarvztr8q-pitujames.vercel.app`, deployment `dpl_96qKteyJxjfpg6gCpThtTNEwjFWB` (READY; build passed). Its anonymous smoke and browser acceptance are not yet complete; it has not replaced production.
- Production: `https://creatorcrew-studio.vercel.app`, immutable `https://creatorcrew-studio-bfyvvvpeg-pitujames.vercel.app`.
- Production deployment: `dpl_8yYG9w6UnqhUL2jUgStx1wZG3Kpf` (READY, public alias confirmed). Anonymous smoke: 34/34 passed after release.
- Known rollback target retained: `https://creatorcrew-studio-8uvdy0ney-pitujames.vercel.app`, deployment `dpl_5PFX2ScpTT1L8CWHahzo9v5gTwgr`.
- Runtime safety overrides retained for the pilot: automation paused; automatic Stories and requested DMs disabled. Do not enable them incidentally while completing assistant setup.
- New connector scopes expose no publishing, send-reply, DM, DNA mutation, provider-sync, arbitrary database or paid-generation tool.
- No database migration was required; typed control records reuse the durable jobs ledger.
- Private-pilot flags were supplied explicitly for these deployments, not a permanent model/account default. Any future release must deliberately preserve intended feature flags. Never remove the paused-automation/disabled-Story/disabled-DM settings incidentally.

## Exact current handoff

The user explicitly approved the action-time request with “karo.” The live `/settings/assistant` connection was created for **TASTE & DARE**, label **My Gemini Pro**, expiring **2 November 2026, 14:39 IST**. It permits the channel's DNA/projects/saved comments/metrics to be read and private idea/plan/reply drafts to be saved; this user's API primary was deactivated without deleting keys. No public send, account pooling or purchase was authorized.

The one-time downloaded file was moved from the browser's default download location into `assistant-client/.private/connection.json` without printing its contents or retaining an extra Downloads copy. Its one-time browser copy was cleared. Refresh confirmed the saved connection. `scripts/assistant-connection-check.mjs` then confirmed production status over the actual stdio bridge: subscription mode, TASTE & DARE, `paidFallback=false`, `deliveryTools=false`, `modelCallsByCreatorCrew=0`.

The user then completed folder trust and Google sign-in directly, with an authentication-success screenshot. `mcp list` now confirms the connector is **Connected**. The first bounded read-only host prompt failed during provisioning with Google's `UNSUPPORTED_CLIENT` response, before creative reasoning. Only the official client's separate non-secret active-email metadata was inspected to confirm the correct account; OAuth credential files were not read/copied. No model output, saved idea, full plan or public action resulted.

The local legacy launcher now explicitly disables overage credits (`billing.overageStrategy=never`) and parent `.env` loading, and uses a narrow policy allowing CreatorCrew reads while private writes require review. It selects no permanent model. The old CLI remains unsuitable for personal Pro even after authentication; do not send the user through repeated login loops.

Replacement boundary approval: after explanation, the user explicitly approved normal Antigravity settings/login outside CreatorCrew with “tike kardo.” No HOME/USERPROFILE override, credential migration, global installer, PATH edit or background daemon was used.

Official portable Antigravity **1.4.7** was downloaded into `.qa-temp/antigravity-pro/agy-1.4.7.exe`, matching the official manifest's SHA-512 and a **Valid Google LLC Authenticode signature**. Native settings did not exist, so the reviewed template was copied only to `C:\Users\GHOST\.gemini\antigravity-cli\settings.json`, without overwriting user settings. The isolated working folder remains `.qa-temp/antigravity-workspace`; the private channel bearer remains in CreatorCrew. The launcher strips API/cloud/endpoint/profile overrides, requires no-overage/review settings, rejects permission-bypass/remote-control/extra-directory flags and exposes only the seven existing private connector tools. The native client default model is not set by this implementation.

`useG1Credits=false` was configured. Pinned 1.4.7 normalizes default keys away on startup; an absent key has its documented false default. A true or malformed value still blocks startup. File, shell and web tool namespaces are denied for this dedicated client; four CreatorCrew read tools are pre-approved, private saves require review. These app settings are not a global website model or account pool. Existing Antigravity users must not overwrite their own settings with this dedicated template.

Read-only `models` returned an available catalog, but that is **not** proof of personal-plan entitlement, correct native login or model generation. `mcp list` returned no user-level servers; CreatorCrew is configured workspace-only, so real in-session discovery remains to verify.

**Terms gate completed after explicit approval:** the earlier attempt was correctly stopped by automatic review. The user then explicitly answered “ha” to accepting Google Antigravity Terms with optional interaction-data sharing OFF. Only after that approval, the initially checked checkbox was unchecked (terminal rendered `[ ]`), Done was confirmed, and the client advanced to folder trust. The three files in the isolated CreatorCrew workspace were inspected; only that exact folder was trusted.

**Current blocker: wrong native account.** The client silently reused `pitujames007@gmail.com` and displayed **Antigravity Starter Quota**, not the requested `tasteanddare@gmail.com` Pro account. No inference prompt, creative generation or private draft save was submitted. The native `/help` and `/mcp` panels were inspected only. The MCP manager eventually listed `creatorcrew-personal` as initializing, alongside unrelated existing native plugins; it did not confirm a healthy CreatorCrew connection. No unrelated tools were invoked, ADC configured or plugins changed. The test session was closed. No native logout, credential/cache deletion or account switch was performed.

Google's [native authentication documentation](https://antigravity.google/docs/install/) describes shared sign-in across Antigravity surfaces and `/logout` as clearing saved credentials. Do not silently purge this existing user's profile merely to switch the test account. Obtain direction for the native switch and have the user complete required Google login/permissions for Taste & Dare. Do not claim a correct-account Pro run or that the new account's optional data-use preference is already verified.

## What remains before saying “Gemini Pro fully works”

1. **Done:** Existing Taste & Dare workspace owner approved the exact seven-day channel read/private-draft connection.
2. **Done:** One-time private connection file stored locally, outside model context and deployment files; production read-only MCP check passed.
3. **Done for legacy client only:** User completed isolated-folder trust and normal Google sign-in using Taste & Dare. No credentials were copied. Replacement-client sign-in/permissions are separate.
4. **Prepared; Terms completed; correct-account acceptance pending:** Official Antigravity client, native no-overage settings and workspace configuration are ready after the user's approvals. The active cached native account was a different Starter account, so no inference ran. Switch to the requested Taste & Dare Pro account through the official login flow, recheck data-use/credits, and verify healthy MCP discovery before host generation. OAuth success/model catalogs do not prove this.
5. Run one clearly named private acceptance project: fetch actual channel context → propose useful ideas → select one → host generates a full plan → deterministic validation → save → reopen CreatorCrew and verify persistence/unapproved status. Only then evaluate actual output quality.
6. Test real host quota exhaustion/revoked connection handling, mobile layout and each additional host before expanding this private pilot.

Remote OAuth connectors, marketplace publication, packaged public distribution, every-host parity and fully unattended subscription-model execution are not delivered by this local pilot. No public posts, Stories, replies or DMs were sent during this implementation. No paid API generation, subscription purchase or billing activation was performed.
