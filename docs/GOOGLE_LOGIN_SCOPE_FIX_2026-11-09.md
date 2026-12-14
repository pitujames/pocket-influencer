# Google login scope isolation — 9 November 2026

**Later acceptance observed:** the creator completed their personal Google step. Their signed-in TASTE Home and private 45-project workspace were then observed directly, including the new five-workspace navigation. No Google Accounts/security page was accessed. The earlier pending real-session statement below is historical; fresh AI, publishing and Drive-transfer acceptance remain separate. Current release evidence: FIVE_WORKSPACES_RELEASE_2026-11-09.md.

## Observed failure and cause

The creator's first basic website login reached Google's `invalid_request` page: the request inherited previously granted YouTube read/upload/comment/analytics scopes together with the separate `drive.file` grant. The actual reported request asked for basic identity, but included `include_granted_scopes=true`.

The installed Better Auth 1.7.7 Google provider defaults `includeGrantedScopes` to true. Google's official guidance confirms that this parameter automatically adds prior grants and can cause warnings/errors: https://developers.google.com/identity/protocols/oauth2/web-server#incrementalAuth . The existing profile-only scope list alone therefore did not isolate login after Drive was connected. The earlier anonymous smoke checks did not exercise that Google account/grant combination.

## Repair

`src/auth.ts` now uses the SDK's supported **includeGrantedScopes: false** option. Basic login requests identity only; explicit YouTube reconnect still requests its own required scopes; the separate Drive flow remains separate. No state, PKCE, callback, credential, grant or account-ownership protection was disabled. `account.updateAccountOnSignIn=false` remains in place to preserve the existing explicit YouTube integration token through subsequent basic sign-ins. No Google Cloud setting or stored grant was revoked or changed by the operator.

## Verification

- Two new tests exercised the actual configured installed Google provider. Both failed before the repair because inherited scopes were enabled; both passed afterwards. They also verify identity-only login, YouTube reconnect without Drive scope and preserved PKCE/state.
- **17 targeted tests passed**, including returning-session/token preservation, cross-owner denial and Drive's separate native consent behavior.
- Full offline suite: **1,277 passed**, six live/model tests intentionally skipped, zero failures. Database overridden to an unreachable local URL; live model flags off.
- Typecheck passed. A missing local pinned TypeScript executable was restored only from the cached official package after matching package-lock SHA-512 integrity; no dependency version, lockfile or system security setting changed.
- Local production build and exact starter/Companion package traces passed (eight and twelve files). The offline local build logged absent/default local auth-secret notices; this is not a successful local real-authentication test. Production configuration was independently exercised by the anonymous login-initiation checks below without reading any credential.
- Upload manifest: 453 files, zero forbidden paths/private files and zero user media/generated documents.
- Preview **dpl_5Grookp7E9YZhtzm8h7ZyU8oA6hE**, https://creatorcrew-studio-ga3t6nant-pitujames.vercel.app, READY; **61/61** anonymous preview checks passed.
- Production candidate **dpl_4k2bvmQJPDPVMvaGm9aksbknvLk1**, https://creatorcrew-studio-had9dr87u-pitujames.vercel.app, READY. Its actual anonymous login-initiation response passed at **08:11:58 UTC**: identity scopes only, no inherited grants, correct callback, PKCE and state present.
- The exact candidate was promoted, and the public alias was separately inspected and confirmed against that deployment.
- The public site's actual anonymous login-initiation response passed at **2026-11-09T08:12:58.145Z (13:42:58.145 IST)**: `email`, `profile`, `openid`; inherited grants false; PKCE/state present; correct callback. Only safe booleans and scope names were recorded, never OAuth state/cookie values or full authorization URLs. These checks initiate normal short-lived anonymous login state; they do not call Google or sign in a real user.
- Public non-delivering smoke: **61/61** passed at **08:13:06.380 UTC (13:43:06.380 IST)**.

Evidence: `.qa-temp/login-isolation-2026-11-09/`, including the failing reproduction, targeted/full results, build/trace output, manifest, deployment inspections, preview/public smoke and candidate/public login-URL contracts.

## Current acceptance boundary

The repaired login page was opened for the creator. The creator must start a **fresh** request from https://creatorcrew-studio.vercel.app/login ; refreshing the old Google error URL reuses the old inherited-grant request. Personal Google account/password/OTP/security/consent steps remain with the creator. A successful fresh real Google callback/session has not yet been observed for this repair and must not be claimed from the API URL check alone.

This repair is not whole-product production sign-off. No paid/model request, social publication, Story, reply, DM, account-security change or old-queue activation was performed. Drive identity/quota were verified earlier, but upload/archive/provider retrieval acceptance is still incomplete.

Rollback reference: **dpl_4ThAQ2SyDubDoQTFmZyhHeFPDwgB** / https://creatorcrew-studio-qto4doic6-pitujames.vercel.app . It contains the earlier hardening but also reintroduces this inherited-grant login problem; prefer a forward repair. Reverting app code never cancels provider-held scheduled posts.
