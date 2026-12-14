> **Historical 1.0 deployment evidence.** For the later website cleanup and staged combined update, read [COMPANION_FINAL_HANDOFF_2026-11-03.md](COMPANION_FINAL_HANDOFF_2026-11-03.md). The user subsequently installed 1.0 manually (confirmed by their screenshot). A later specific human approval authorized the final site-helper scope and combined rollout. The final website is live and files updated; actual Chrome Reload/Pro acceptance remain pending as recorded in the final handoff.

# CreatorCrew Companion — release evidence, 3 November 2026

## User-visible result

The optional Chrome companion is implemented alongside the existing Pro & API workbench. A creator prepares one saved channel/project brief, explicitly loads it in the companion, copies it and runs it themselves in Gemini. Only the answer they select through the Gemini context menu is held for return. CreatorCrew shows an incoming review card before changing any field. Accept, save/compare, choose an answer and save private team input remain separate actions.

The extension does not sign in, verify Pro entitlement, invoke a model, press Send, scrape a chat, switch accounts, activate an API key, publish, reply, or start background agents. The existing manual copy/paste path remains available. Optional API generation still requires a separately configured active API and explicit approval; no live request was made for this release.

## Implementation

- Manifest V3 Chrome desktop side panel; six explicit permissions: activeTab, scripting, storage, sidePanel, contextMenus and clipboardWrite. No host permissions, content scripts, cookies, clipboard read, debugger, external messages, telemetry or network backend. CSP blocks extension network connections.
- Official CreatorCrew/Gemini origins only. One prepared brief and one selected answer in extension session storage. No Google session or credential reads.
- Draft/channel/version/nonce/destination checks prevent accidental retargeting. Comparison notes have a separate destination. Changed/refreshed briefs require deliberate recovery; a held answer cannot silently move to a different project.
- Website review card requires explicit acceptance. Digest status distinguishes preview from persisted answer and matching selected private handoff. An uncertain import is persisted before crossing the tab boundary and cannot be blindly replayed.
- `/settings/assistant/companion` provides the install guide. `/api/companion/download` requires sign-in and responds with private/no-store/nosniff headers. Downloading is not installation or live acceptance.
- Fixed ZIP allowlist: 11 generic source assets plus a generated SHA-256 package inventory. No connection file or credentials. Runtime trace checks and the Vercel source upload allowlist guard both download packages.
- Original brand icon is copied unchanged. No unrelated personal media was read or modified.

## Verification completed

- **1,018 offline tests passed; six live tests skipped; zero failures** after corrections. TypeScript passed. Tests use synthetic data/mocked Chrome APIs and no live model calls.
- Combined isolated PGlite acceptance verifies prepared brief → selected-answer transport boundary → separate real draft persistence → reload → exact unapproved private team handoff, ownership isolation and idempotency. No publications created or provider secrets decrypted in this test.
- Extension controller tests cover wrong origins/projects/versions, copied prompts, possible credentials, oversized results, temporary-access failure, separate comparison destination, worker-session recovery and uncertain delivery without replay.
- Production build passed, 52 generated pages. Local and Vercel builds both passed exact traces: eight native starter assets and 11 companion runtime assets.
- Vercel dry-run: 399 sources, eight native starter assets, 12 companion build sources (11 shipped assets plus the TypeScript declaration), zero forbidden/private/user-media paths.
- Supported local browser checks used fictional fixtures. Wrong-brief imports rejected. Correct imports did not change fields before explicit acceptance. Pro-answer and comparison-note destinations were exercised. Review, desktop guide, mobile guide and actual panel layout screenshots saved under `.qa-temp/companion-2026-11-03/`.
- Mobile guide and panel had equal document/client widths (360px content within a 375px viewport, with scrollbar); no horizontal overflow observed. Panel fixture disables browser controls and states that it is only a layout preview. Temporary viewport reset and local QA tab/server cleaned up.

## Package

- `.qa-temp/companion-2026-11-03/CreatorCrew-Companion-1.0.0.zip`
- 1,365,874 bytes; SHA-256 `fb321f67e0b019cd8fc15f5b60b102c14963b2cf5598c20971b0677688be170e`.
- Extracted install folder: `.qa-temp/companion-2026-11-03/install/CreatorCrew-Companion`.
- Unpacked local Chrome distribution; not published on Chrome Web Store.

## Deployment checkpoint

- Candidate ready: `dpl_7tKwZM2DDyp3c6QmVSJz7StzDcrt`, https://creatorcrew-studio-1likrgk8n-pitujames.vercel.app.
- Current retained baseline: `dpl_68LBqFPM9cype3pXsvJgZvRt6dLi`, https://creatorcrew-studio-5jnx1mz6x-pitujames.vercel.app.
- Interrupted candidate smoke had 53/54 confirmed anonymous boundaries; `/accounts` request was interrupted while the host was inactive and produced no HTTP result. The complete recheck subsequently passed **54/54** without source changes (`candidate-smoke-recheck.json`).
- Promoted the exact candidate `dpl_7tKwZM2DDyp3c6QmVSJz7StzDcrt` to https://creatorcrew-studio.vercel.app after confirming the old alias still matched the baseline. The promoted public site passed **54/54** anonymous non-delivering checks (`public-smoke.json`). The installation guide is live at https://creatorcrew-studio.vercel.app/settings/assistant/companion.
- All seven runtime/build flags were explicitly preserved: automation paused; Story publishing, requested DMs and editor sharing disabled; existing assistant pilot enabled with existing pilot email; Drive-media flag enabled. No database migration, permission change, worker tick or public social action was performed.

## Installation and acceptance boundary

The user specifically approved installing this exact extension. The Chrome browser connector reported unavailable. To avoid reading an authenticated origin previously denied by automatic approval review through another control surface, the agent asked the user to open `chrome://extensions` first, then explained that simple step. No extension has yet been installed, Developer mode has not been changed, and no installed-Chrome transport or live Gemini acceptance is claimed.

The existing authenticated CreatorCrew-origin browser grant remains separate and pending. Extension-install approval does not substitute for that grant. No authenticated-origin bypass was attempted. Whole-site production readiness, automatic comment replies and live Pro entitlement are not established by this release.
