# Unreleased Google sign-in preservation fix — 6 November 2026

## Superseding release checkpoint — 8 November 2026

This source repair has now passed the complete offline suite (1,230 passing, 6 intentionally skipped live tests) and was included with the cloud-scheduler release `dpl_7F7s4aN9LbDBNczTrp8vACS1Bfvz` at https://creatorcrew-studio.vercel.app . Production alias resolution and 60/60 anonymous smoke checks were verified. The historical pending status below is preserved for audit, but this code repair is now deployed. No Google account/security permission was changed; previously lost YouTube access still needs legitimate reconnect and is not claimed fixed by deployment alone.

User switched to the urgent Instagram-only sushi release before this earlier repair was fully validated or deployed.

`src/auth.ts` now sets account.updateAccountOnSignIn=false. Installed Better Auth 1.7.7 previously replaced an explicit broader Google integration token with a basic website sign-in token while preserving the older stored scope string. The public OAuth helpers were exercised against actual production auth options and an isolated PGlite database in `tests/google-signin-preservation.integration.test.ts`.

Before fix: 2 failures reproduced token downgrade; cross-owner rejection passed. After fix: preservation, explicit same-owner reconnect and cross-owner rejection passed; existing auth-config test passed (4 checks total). Typecheck and Next production build plus both package traces passed. No live Google tokens were read and no account/security grants were changed by the code repair. Full suite run did NOT pass: see `.qa-temp/reply-coverage-2026-11-05/auth-full-tests.log` (8 failed files, including Windows EBUSY cleanup); investigate failed initialization/cleanup and rerun before promotion. No Vercel deployment or promotion was triggered for this repair. Do not call it live.

YouTube fresh comment sync returned insufficient authentication scopes. Same-grant reconnect was left for the user at Google's unverified-app security screen; user said they would complete it themselves, not that it was complete. Do not bypass the warning. A source fix cannot restore an already-downgraded token without a legitimate completed reconnect.

Coverage completed before the sushi release: original 12 policies plus 19 metadata-only native-post setups = 31 active project policies. Exact current provider-returned matches: Instagram 20/20; Threads 17/17; Facebook 9/9; YouTube 9/15 configured, six native videos still lacking setup and live YouTube access blocked. Native list counts are not proof every platform has twenty posts. Newly added settings being ON is not proof all comments have been replied to. The sushi release subsequently added its own Instagram-only policy separately; see `docs/REEL_RELEASE_2026-11-06.md`.
