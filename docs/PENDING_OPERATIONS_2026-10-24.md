# Preserved operations work — historical handoff

**25 October update:** the user explicitly resumed P1/P2. Reviewed operations work and further fixes are now deployed as `dpl_5PFX2ScpTT1L8CWHahzo9v5gTwgr`; background sends are paused and Story/DM flags remain off. See [the current verified report](P1_P2_RESUMED_2026-10-25.md). Google owner verification and managed-runtime/provider acceptance are still open. The notes below describe the earlier paused/Idea-only state, not the current public release.

The user redirected work to Idea quality and paused sign-in-dependent production setup until they say **“p continue”**. Do not resume Google Cloud/AI Studio sign-in or service changes before that instruction.

Local changes made before the redirection remain in the main workspace:

- Worker completion-based health rather than tick receipt, token-fenced lease completion, stale in-flight delivery quarantine, persistent failure counts and an emergency pause setting.
- Private workspace-readiness page and a bounded read-only Instagram setup preflight; the live preflight has NOT been run.
- A synthetic physical PGlite backup/restore drill: four checks passed, including exact persisted state, reviewed revisions/drafts/receipts, duplicate/foreign-key constraints and separate encryption-key necessity. Generated archive and report are in `docs/operations-drill/`. This is NOT a production backup, managed PostgreSQL restore/PITR check or media backup.
- A credential-free local production-server check: 64 anonymous reads, concurrency 4, 64 passed, recorded p95 104ms. The script refuses local environment files, uses an environment allowlist and targets its own loopback server. This does not prove live/authenticated/provider load capacity.
- Synthetic database/session/worker/preflight tests. No production DB credentials or real content were exported.

The full local regression at the Idea handoff was 561 passed / 6 deliberately skipped. These operations changes need a separate reviewed rollout and actual operational/provider acceptance; no active external alert delivery has been installed or verified.

The public Idea-only release `dpl_9qHFxGGt8Z4Z9chuAnHtcwoLnzvj` was built from `.release-idea-2026-10-24/`. It deliberately omits these pending operational changes and retains previous deployed worker/account behavior. The workspace root and public source therefore differ intentionally. See `IDEA_QUALITY_UPGRADE_2026-10-24.md` before deploying anything else.

Cloud Console and AI Studio both required Google “Verify it’s you”. Their temporary tabs were closed when the user paused this work. No terms, billing setup, API enablement or additional permission was accepted. A future authorized continuation must re-check the intended original OAuth/AI projects, never infer a free tier from a model name or a saved Connected badge.
