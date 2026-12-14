# CreatorCrew workspace cleanup — 29 October 2026

The workspace cleanup is deployed. This is a UI/release checkpoint, not whole-product production certification.

## Released

- Shared desktop navigation: Home, Projects, Discover, Analytics. Current-project workflow is contextual; skipped Idea/Plan stages stay skipped for direct uploads.
- Mobile: four main destinations with an accessible More menu; mobile search is visible. Search results retain keyboard focus; menus support Escape.
- Projects: searchable/filterable compact list, actual stage, next action and date. Twenty existing projects remained visible after deployment; no project was deleted or rewritten.
- Compact, consistent headings, spacing and controls across workspace pages. Repeated setup, research, editing, timing and permission explanations use progressive disclosure.
- Accounts prioritizes connected/attention-needed platforms; other platforms remain available. Pro retains explicit permission/consent/expiry boundaries and contextual task links.
- Missing metrics, failed/partial sync reasons, stale references, unsupported capabilities and operator setup remain visible or explicitly labelled. No false trend/model/delivery proof was added.
- Calendar dates have an explicit timezone; captures use labelled UTC and plan schedules use their approved timezone. This fixes the server/browser date mismatch found during signed-in verification.

## Evidence

- Final offline regression: **907 passed; 6 live suites intentionally skipped** (139 passing test files).
- TypeScript passed. Initial local production build passed after using a temporary in-memory local secret and permitted build-file access. Final cloud build/typecheck and exact-eight-file starter runtime trace passed.
- Final candidate smoke: **43/43**. Final public anonymous smoke: **43/43**. These are non-delivering route/access checks, not live model or social acceptance.
- Desktop (1280) and mobile (390) visual checks covered Projects, Discover, Analytics, Accounts and Pro. Project search, stage filter, keyboard result navigation and mobile More/Escape were exercised. Fictional fixtures were labelled and are 404 in production.
- Initial release file-list review was automatically denied until payload safety was established. A local hash/ignore audit and the subsequently approved actual Vercel manifest passed: 340 entries, exactly eight generic starter sources, zero forbidden/private paths, zero personal media. An empty obsolete QA route directory was removed; no guard was weakened.

## Deployment

- Public: https://creatorcrew-studio.vercel.app
- Final immutable: https://creatorcrew-studio-cc5bwuci7-pitujames.vercel.app
- Final ID: `dpl_E6tad58zCqkYixzZdHaWwhcYtGFM`
- UI checkpoint before the date correction: `dpl_Cn9QRsg6mVLV7jGRbFCoti9wqqNw`
- Retained pre-cleanup rollback: `dpl_8FgEEHB7PRzfoMeb6QF8VCdpRLnM`, https://creatorcrew-studio-rijg0xo91-pitujames.vercel.app

Existing runtime AND build values were retained: automation paused; Stories, requested DMs and editor sharing disabled; the same channel-scoped assistant pilot remains enabled. No paid model/research call, public post/reply/DM/Story, purchase, new grant or security setting change occurred. Facebook publication remains paused.

## New follow-up: storage

The user has now authorized implementing/testing/deploying a Drive master-file flow: one canonical master; project metadata and confirmed platform permalinks retained; avoid permanent duplicate Vercel video copies. Existing app code currently stores final uploads in Blob and does not automatically retire them. Drive currently has folder-link handoffs, not an authenticated media-storage connection.

The storage feature is **not implemented or verified by this UI release**. Build it separately, preserve existing sources/projects and pending uploads, verify account/storage and complete native Google permission approval before live Drive use. Never make Drive folders public or activate paid billing. Do not imply a social post permalink is an original downloadable master. Only app-owned, independently verified archived media may become eligible for Blob cleanup; pending/failed/uncertain deliveries must block cleanup.

## Storage follow-up released

The separate storage implementation has now been deployed as dpl_8SJcBSpLZQroSgB1QLD3PHM3Z5aP. See MEDIA_STORAGE_HANDOFF_2026-10-29.md for the implementation, 952-test regression, 49/49 candidate/public checks and the remaining real Google Drive setup/acceptance gate. The prior UI-only deployment details above remain historical evidence.
