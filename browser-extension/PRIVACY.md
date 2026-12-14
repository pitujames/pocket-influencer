# Privacy

CreatorCrew Companion uses the existing activeTab, scripting, storage, sidePanel, contextMenus and clipboardWrite permissions. The automatic content helper is restricted to the official CreatorCrew site and handles only the AI workspace/hooks paths. No cookies, clipboardRead, debugger, nativeMessaging, telemetry, model endpoints or additional host permissions are declared. Extension-page CSP blocks network fetches.

The website Open button can save/connect its private prepared task, copy that exact task and open only the fixed official Gemini or Meta AI page. This requires actual user activation, Chrome's user-action side-panel gate and a short-lived, single-use, same-tab launch ticket. A newly opened assistant receives no automatic message; the user pastes and sends. Clipboard write failure is explicit and retains a manual Copy & open fallback.

The user-selected context-menu action brings only the selected answer to the matching CreatorCrew review card. It is not an automatic database save, team handoff, approval or public send. Draft, channel, assistant, prompt, version and nonce must match. Unknown or uncertain transfers are not silently replayed or retargeted. Selected text containing recognized credentials is rejected. Private chat URLs and assistant authentication data are not stored.

Task shortcuts open only fixed CreatorCrew tools, using channel/project identifiers from a validated binding. They do not publish or call a model. After a user-requested private save, the website can acknowledge an exact saved answer hash and release only the matching local recovery selection; mismatches or stale bindings keep it.

Browser session storage holds one task and selected answer plus small transfer/launch status receipts. It does not hold Google/Meta login credentials or persistent tokens. Clearing the companion session does not remove saved CreatorCrew work.

The companion does not verify account identity, model/subscription entitlement, native analytics access or returned metric accuracy. User-run assistant reports remain separate from verified provider snapshots. It does not change security settings, connect accounts, rotate subscriptions, activate APIs/billing, publish, reply, DM, invite editors or share Drive files.
