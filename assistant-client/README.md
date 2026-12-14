# Connect Your Pro — local assistant pilot

For setup and troubleshooting, read **[START-HERE.md](START-HERE.md)**. Download the generic starter ZIP from the signed-in CreatorCrew setup page and your private channel connection separately. A Pro subscription is not an API key or a website-wide model backend.

## What is included

- `bridge.mjs`: newline-delimited stdio MCP; reads the private connection itself and exposes only the authorized channel's read/private-draft tools. It does not call a model.
- `setup.mjs` / `Start-CreatorCrew.cmd`: prepares a dedicated `workspace` and its `.agents/mcp_config.json` plus skill. It performs no login, model request, software install or Google setting changes. Existing different workspace files cause a clear stop instead of an overwrite.
- `GEMINI.md` and `skills/creatorcrew/SKILL.md`: workflow guidance for your own native assistant, including paged contracts and full structured plan saves.
- `.private/connection.json`: your separately downloaded bearer, never included in the generic ZIP, model prompt or deployment. Existing valid connections are reusable and are not recreated, moved or read by setup.

The kit requires Node.js 24+ and a supported official interactive Antigravity CLI. No vendor binaries, credentials, API keys, absolute paths from a developer's PC, pricing, fixed model or shared Google account are distributed. Your own account, entitlement, chosen model and quota remain the native client's responsibility. The standalone app and other hosts are not claimed as accepted by this pilot.

## Operational boundaries

Keep review/Ask mode and extra credits OFF. The website never receives your Google password, OAuth cache or subscription session. Legal Terms, optional data sharing, folder trust and native permissions must be reviewed in the official client by the user; the kit does not accept or bypass them. It does not overwrite native/global settings. Published delivery stays in CreatorCrew's normal approval flow, not the private MCP tools. The research tool can save reviewed references to Trending & Outliers; it cannot approve or publish them.

This is a user-directed native workflow, not a consumer-account worker service. Do not wrap headless Antigravity in a third-party agent, rotate accounts on quota exhaustion, use credentials as a public API proxy or silently activate paid fallback. Legacy Gemini CLI files remain in this repository for historical compatibility but are **not distributed as the personal-Pro path**. `launch-antigravity.mjs` now only prepares and hands off; no client is launched.

Deployments must explicitly include only the starter manifest's approved files. Never include the whole `assistant-client` directory: it can contain `.private` data. The download route uses authenticated pilot access, private/no-store headers, a fixed source allowlist and content safety checks. It creates no channel grant and runs no model request.

## Acceptance remains explicit

Offline package, bridge and database tests do not establish live Pro compatibility. Report each checkpoint independently: connection authorized, native MCP healthy, correct account/plan verified, idea generated, complete private plan saved, and saved plan reopened. No claim that a Pro plan automatically improves creative quality or covers hosting/storage costs is made.

Sources: [official MCP support](https://antigravity.google/docs/mcp/), [consumer usage boundary](https://antigravity.google/docs/faq), [installation](https://antigravity.google/docs/install/), [extra credits](https://antigravity.google/docs/cli/credits/).
