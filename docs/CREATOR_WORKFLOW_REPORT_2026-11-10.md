# CreatorCrew — repair and acceptance report, 10 November 2026

Status: **Live and verified for the listed repairs.** Final deployment, anonymous public checks and the specifically approved signed-in platform-count display all passed. This report includes the creator-flow changes started on 9 November; separate public-launch gates remain below.

## What changed

| Request | Result |
| --- | --- |
| Put Meta AI / Gemini / My API first | All three choices appear before the creative form. Availability describes this browser's Companion or saved API configuration, not an independently verified Pro subscription. |
| Explain setup clearly | Each choice has its own setup guide and returns to the same task. Selected project, assistant, filters and unsaved answers are retained temporarily in this browser. Empty optional ideas also retain the assistant choice. Cost approval is never restored. |
| Bring back useful idea cards | Separate directions show the supplied hook, payoff, filming, channel fit and actual original-post links. Original suggestions without sources are labelled honestly. Selecting a card preserves the full original answer. |
| More ideas / more research | Previous answers and filters are preserved; a new private brief excludes earlier titles/source links. Exact repeated titles cannot be developed. This action does not run a model. New API generations still require fresh approval. |
| Match TASTE & DARE's actual show | Participant games, dares, comedy and bill stakes are prioritised. Generic food/place reviews are retained in a separate optional list. Metadata matches remain candidates until footage and format are reviewed. |
| Show all-platform coverage honestly | Actual links are counted per platform. Missing Instagram/Facebook/Threads/X/Pinterest research stays missing rather than being represented by a YouTube-only result. Own-account history is separate from competitor/outlier evidence. |
| Correct misleading analytics | The latest imported public video is selected first, then its matching snapshot and sync receipt. An older video's recently refreshed metrics or successful sync cannot be attached to the new video. Missing data remains unavailable; true zero remains zero. |

Source collection is bounded to twelve returned rows per provider even if the provider ignores its requested limit. Titles/excerpts are also made safe for PostgreSQL JSONB: null characters and truncated emoji/surrogate sequences cannot break the save. A real JSONB regression failed before this repair and passed afterwards. Errors retain only a safe failure stage; raw provider errors, tokens and credentials are not stored or displayed.

Google Analytics permission checks now use the exact Google scope identity. No permissions were granted or expanded by this repair.

## Actual acceptance observed

- Desktop and 390 × 844 mobile layouts were inspected with fictional local data. The temporary preview server was stopped.
- In signed-in TASTE & DARE, the chosen Full Journey test project, Meta AI choice and typed input survived a trip through the setup guide. The final empty-optional-idea case also preserved Meta AI and Thane/short-video filters. Temporary test-only form text was cleared.
- Two explicitly fictional directions were saved in private draft `a6aa550a-42ae-4009-8054-a743295f0eac`. More ideas created `0dbd2260-8252-4d3a-8af1-e14939991e7c`, showing a new brief and an Earlier batches link containing both old titles. Reopening the parent restored both cards; selecting one did not delete the other. No project handoff, public action or model request ran. The existing three workbench records were preserved; only two named private acceptance records were added. Project count remained 45.
- A free DNA research run returned four public YouTube references. One game/food metadata candidate appeared in the primary list; three food/place references were separated. The actual original link, creator size, publication date and missing outlier baseline were visible. No independent footage review or verified trend was claimed.
- Free analytics refresh completed for **4/4 recent projects**, with `includeAI:false`. The selected YouTube video had 11,358 saved views; the selected Instagram reel had 1,708 views, three saves, five shares and seven seconds average watch duration at the recorded 9 November 19:02 IST capture. Those are video snapshots, not current account-wide totals. Unsupported Facebook metrics remained unavailable; a saved Threads share value of zero remained zero.
- Connected Meta reference collection initially failed, and the later diagnostic narrowed the failure to database saving. The source-text repair was reproduced with real JSONB before release. After the Unicode-safe repair, the real live recheck saved **36 connected references**. These are twelve own-account posts per Meta platform, not competitor/outlier discoveries. No extra model, public action or account grant ran. A subsequent display regression was found and corrected: the coverage counter had applied a 24-link card limit to the full source inventory, hiding the later platform links and separate YouTube references. The count regression now tests all 36 own-history links plus independent YouTube evidence.

## Tests and deployment evidence

- **1,319 offline tests passed, zero failed; six live/model tests intentionally skipped.**
- Focused ownership, receipt, recovery and JSONB checks: **39 passed**. The added multi-platform inventory count regression, final TypeScript check and complete 1,319-test suite passed after the final canonical-URL correction.
- TypeScript passed. Preview and production-configured builds completed successfully.
- Preview: `dpl_FGHSoB9Ah7RCHqAhHcwtuKwvhEjJ`, https://creatorcrew-studio-8tktpiav9-pitujames.vercel.app — **68/68 anonymous route/access checks**.
- Active production deployment: `dpl_CYcEbY2GNx6TfxUX8P811ZZo15kV`, https://creatorcrew-studio-k090a29o3-pitujames.vercel.app. Public alias https://creatorcrew-studio.vercel.app was inspected and matched this exact Ready deployment. Preview, production candidate and live public access checks each passed **68/68**. Final public Google initiation also passed.
- Basic Google initiation passed identity-only email/profile/openid scopes, state/PKCE, the correct callback and no inherited grants. No Google login/security screen was automated.
- Upload manifest: 473 files; zero forbidden/private files and zero user media/generated documents. Runtime traces remain exactly eight approved starter files and twelve approved Companion files. No new extension permission/update is required for these website changes.

Sanitized evidence is under `.qa-temp/creator-workflow-fixes-2026-11-10/`; earlier acceptance and the failing-before/passing-after regression are retained under the corresponding 9 November folder. No credential, media copy or database export was included.

## Boundaries and remaining gates

Account-wide native analytics totals/reporting windows are **not imported**. App inventory counts are deduplicated imported provider IDs, not proof of the complete native channel. Native latest videos that have not been imported are not claimed as the app's latest imported video.

No fresh paid/live model generation was run. Real user-operated Pro creative quality and complete generated-plan acceptance remain separate from text transfer, private draft saving and offline fixtures. Universal free Instagram/Facebook competitor-video search is not established by an account-history connection.

New connected history remains on Discover and is not automatically exported into AI prompts. Automatic approval review rejected that additional data export because the exact payload/destination was not authorised; the safer dashboard-only path is implemented and tested.

The earlier held gates remain: a newly approved real timed release; private Drive upload/archive retrieval and editor access; physical mobile/export/music acceptance; independent two-user/backup-restore/load/alerts evidence; and actual supported Story/eligible DM delivery. First-fifty-liker/bulk-follower DMs are not represented as supported. This release is not whole-site public-launch sign-off.

Existing comments-only worker separation and scheduled posting were preserved. Story, requested DM, comment-thanks and editor-sharing switches remain off. No purchases, extra AI credits, public posts/replies/DMs, media changes, account/security changes or secret reads occurred. No old queue was activated.

Rollback for the final count correction: `dpl_GtWchpAN7HujjZsPbmGHSnDPrHCm`, https://creatorcrew-studio-pve06otlk-pitujames.vercel.app. It preserves the source-save, selected-video receipt and login repairs but predates the complete platform-count correction. The older `dpl_99E7G32sC4JjqEwZr2ecdSB2EQQf` lacks the Unicode/source-save repair. The older five-workspace rollback `dpl_7eRUAm6bYezRvv7oTamEcLMVpZqh` is also retained. Rollback must preserve receipts/idempotency and must never replay deliveries or imply cancellation of provider-held schedules.

## Final signed-in verification

The source-save result was observed live: **36 connected history references saved**. After the final display correction and the creator’s specific read-only browser approval, the authenticated Discover page was reloaded and showed:

| Platform | Saved links | Verified display scope |
| --- | ---: | --- |
| YouTube | 4 | Supplied/saved public references; not independently reviewed footage or outlier proof |
| Instagram | 12 | Own account history only |
| Facebook | 12 | Own account history only |
| Threads | 12 | Own account history only |
| X | 0 | Unavailable / not checked |
| Pinterest | 0 | Unavailable / not checked |

The summary listed all four platforms with saved evidence and the connected-post disclosure showed 36. This was a reload/read of existing saved data, not another provider collection or model request.

Automatic approval review had initially denied that final authenticated reload. The creator then explicitly approved this exact read-only origin check, and the supported browser check succeeded. No alternate surface, raw authenticated command, credential read or other bypass was used. The temporary browser verification block is **resolved**; the separate AI data-export boundary remains as described above.
