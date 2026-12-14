# Project media handoff — implemented locally, not Drive/editor account integration

27 October 2026, IST. The first phase is a private owner workspace, not a Google Drive connection. A separate project-scoped, view-only editor brief is implemented behind `CREATOR_EDITOR_SHARING_ENABLED=false` by default. Rollout evidence is recorded separately by the coordinator; this document is not a production or live Drive sign-off.

## Working local implementation

- Each Project Library card and the selected project's Edit page links to `/handoff?project=<id>`.
- The signed-in project owner can save two separate Google Drive folder URLs, an editing brief, target date, reference notes, creator feedback and a manual handoff status.
- Folder URLs must use HTTPS on the exact `drive.google.com` host and a supported folder path. File/download/redirect links, credential-bearing URLs, fragments, encoded paths and token/resource-key queries are rejected. Permitted account-specific folder paths and `usp` sharing hints normalize to the same canonical folder ID. Identical raw/exports folder IDs are rejected.
- Saved folder links open Google Drive in the user's own browser. CreatorCrew does not fetch or inspect them. A saved link is explicitly labelled **access not verified**; URL validation does not prove a folder is restricted.
- Moving beyond draft requires a useful brief, both distinct folder links and the owner's own acknowledgement that restricted sharing/raw-original protection was checked. This is recorded as a user statement, never as verified Google permissions.
- The saved copyable editor brief includes project title, brief, target date, separate raw/export destinations, references, feedback, original-protection instructions and explicit permission/review boundaries. Unsaved form edits cannot silently enter a supposedly saved brief.
- Creator review is a manual **handoff-record** status only. Every artifact remains `approved:false`; no final-video/plan/release approval or publication status changes.

## Durable storage and isolation

The feature uses the existing revisioned `artifacts` table with kind `media_handoff` and versioned JSON payloads. No migration, new table, project-stage change or existing-project rewrite is required. Each read joins the project to the signed-in owner's channel. Each save validates on the server, locks the owned project, compares the expected handoff revision ID and confirms an identical latest request retry only once. Stale tabs cannot overwrite newer creator feedback. Unknown/malformed historic handoffs are preserved and blocked from replacement through this UI.

Only draft metadata is stored. No Google OAuth credential, account session, private link token, editor invitation or social credential is requested. The user is told not to paste credentials into free-text fields. `/handoff` is owner-only; sending its URL does not give an editor CreatorCrew access.

## Gated view-only editor brief

`/editor/handoff` is a separate minimal view. If the deployment gate is deliberately enabled, a verified owner must explicitly approve an exact named email before its verified login can read this project's saved handoff. A link alone grants nothing. Authorization is checked fresh on every request and is bound to the project and channel. The view excludes Channel DNA, owner credentials, other artifacts, AI and publishing capabilities. Owner preview works without enabling external access. Grants are revisioned, compare-and-swap protected and revocable even while the feature gate is off. No invitation email is sent. Drive sharing must still be separately approved and configured in Google Drive. No real editor grant was created during implementation.

## Deliberately not performed or claimed

- No Drive OAuth, folder creation, upload, invitation, sharing/permission change or external URL fetch.
- No verification of the claimed 50 TB entitlement, owning Gmail, folder visibility, inherited permissions or editor identity.
- No active external editor membership, editor write/publish role, invitation email, notifications, export-file version syncing or resumable Drive upload integration. Only the gated view-only app permission described above is implemented.
- No model/provider call, paid service activation, public post, Story, reply, DM or deployment.

Those require separately authorized account/permission setup and real acceptance. An editor should receive only project-scoped app access, read/download access to raw originals, and appropriate write access to a separate exports area. Saving a URL or app grant does not implement or fake Google permissions.

## Verification

Offline tests cover folder/schema rejection, canonical same-folder detection, optional draft compatibility, readiness/review acknowledgement, genuine PostgreSQL owner isolation, stale revisions, duplicate retries, malformed-record preservation, no project workflow mutation, no automatic approval/delivery, private manual-copy wording and escaped untrusted reference text. Editor tests additionally cover the disabled gate, owner preview, exact verified recipient/minimal data, cross-owner and unverified denial, revocation while disabled, request-reuse protection and normalized email. All external fetches are disabled in the database acceptance fixture. TypeScript passed. Final integrated test count and browser/build evidence are recorded by the coordinator; this document is not a real two-account or live Drive sign-off.
