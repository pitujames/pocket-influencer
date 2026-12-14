# One project, platform-specific video cuts

## Implemented locally

- Existing projects retain their `final_video` base upload and historical release fingerprint when no rendition has been selected.
- Before delivery starts, an owner can upload an explicitly named cut for one or several selected platforms. Other platforms continue to use the base. The base file is never overwritten by a platform cut.
- Optional `video_rendition` artifacts store the exact source, base ID and targets. No schema migration or historical project merging is needed.
- Owners can explicitly restore selected destinations to the base; old files and selection history are preserved.
- Edit and Publish show the selected label/filename for every destination, with an authenticated, project-scoped preview. Storage credentials and signed URLs are not returned to the browser.
- Adding/replacing/restoring a cut changes the release fingerprint. A stale approval cannot publish it. The release approval also checks the reviewed mapping revision.
- Publishing context and atomic claims select the same destination-specific video. Other destinations keep their own selected cut.
- Upload tokens capture the base and current mapping revision. A late, repeated or conflicting callback cannot silently replace the mapping: duplicate callbacks are ignored, and stale uploads are preserved but not activated.

## Deliberate safety boundary

Video versions cannot be changed while any destination is queued, sending, scheduled, processing, uncertain, or already delivered. Active/completed delivery jobs also lock versions. A definitively failed pre-send attempt or cancelled pre-send schedule does not by itself imply a public post; the publication and job guards are rechecked at completion and under the delivery claim lock.

This is a pre-delivery rendition feature, not an editor for a partly published release. The two already-existing published projects are not combined, republished, or modified. Start a new project for a different release after delivery has started. Mid-flight per-destination replacement would require a broader release/Story workflow and is not implemented.

An uploaded video remains an unreviewed creative asset. The artifact's source-binding flag only says it matches the current source/base snapshot; it does not approve the edit, watch its contents, or grant posting permission. The explicit release review remains mandatory for all rendition mappings.

## Verification

Tests use fictional media, an isolated in-memory database and mocked storage-token callbacks. No actual file was uploaded, signed link fetched, model called, post published, Story delivered, message sent or paid service activated. This document does not claim live provider acceptance or deployment.
