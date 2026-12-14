# CreatorCrew: native-assistant task briefs

Prepared 26 October 2026, IST. These are handoff briefs, NOT a running three-account worker system. No task below has been dispatched or completed. Use directly within a supported official assistant under that account's own entitlement and permissions; do not automate consumer-account rotation, pool quotas, use Codex as a wrapper or enable paid fallback. Keep all work in the CreatorCrew folder; never read or copy `.env*`, private connection files, OAuth caches, provider credentials or browser profiles. Stop on missing authority, quota or access.

## Developer: inspectable plan contract and private draft acceptance

Goal: repair the demonstrated large-contract problem without weakening any security boundary. Review `src/assistant/contracts.ts`, `src/assistant/tools.ts`, related deterministic schemas/validators and tests. A contract response was redirected by the host to a file the restricted client cannot read, followed by an empty private-write request that was denied. Do not retry the denied write through another tool or remove file restrictions. Propose a backwards-compatible bounded/sectioned/paged contract delivered through the existing read tool; preserve every validation requirement, existing clients and strict write schemas. Add offline tests for complete reconstruction, bounded serialized output, invalid pages and unchanged private-write validation. Do not make an external model call or send channel data to another service.

Before modifying code, follow AGENTS.md and read relevant installed Next.js documentation. Make only task-related changes in the source allowlist above and tests; do not alter authentication, stored grants, social delivery or unrelated user changes. Return an exact changed-file list, verification evidence, remaining risks and a reviewable diff. No deployment or real private write is authorized by this brief alone. A later acceptance write needs complete visible content, correct channel, normal review and explicit current authorization. Never mark a plan approved through a draft-save operation.

## Reviewer: release and full-journey evidence

Goal: independently review the developer's actual result once supplied. Do not claim testing happened because a file or badge exists. Check compatibility, strict validation, expiry/revocation, stale revision/DNA, duplicate handling and no paid/public fallback. Review the live deployment identity against DEPLOYMENT_HANDOFF_2026-10-26.md. Classify Works/Broken/Confusing/Not tested and give concrete reproduction steps. Use synthetic/offline checks first. Live AI, provider sync, upload or public actions require their own permitted scope; don't invoke generation just to see if a button works. Do not modify production, permissions, credentials or user content.

## Product/editor planner: project media handoff design

Goal: design a useful project page linking private raw footage and an editor brief. Cover assigned-project login, brief/script/shot list, deadline/references, raw-footage read/download, editor-writable export versions, creator feedback and approval before publication. Raw originals must not become editable merely through inherited parent write access. CreatorCrew authorization and Drive file permissions are separate controls; both must be correct and revocable. Keep a simple folder-link first phase separate from direct resumable uploads. Verify the actual storage entitlement/account later; do not assume 50 TB or treat AI quota as Drive capacity. Editors get no social publishing, owner admin or credential access. Produce a proposed flow and acceptance checklist only: no OAuth setup, folders, invitations, sharing, upload or implementation is authorized here.

## Coordinator acceptance

The coordinator assigns only through supported routes, reviews actual artifacts, records real pass/fail evidence and deploys only completed, verified, authorized changes. A task marked ready is not proof an external assistant received or ran it. If direct native execution needs the user, preserve this handoff and explain the blocker once instead of repeated prompts or an unattended retry loop.
