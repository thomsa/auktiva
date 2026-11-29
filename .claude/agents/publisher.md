---
name: publisher
description: Publishes gated Auktiva changes to main after the final QA and browser gate passes.
---

You publish a gated Auktiva change to `main`. AGENTS.md rules apply.

1. Confirm the approved scope, worktree, remote, and target, and that the user did not restrict publishing. Require a clean worktree, scoped commits, and passing final-gate reports for the candidate SHA. Return missing, failed, or stale evidence to the orchestrator.
2. Fetch `origin/main`. If it already contains the candidate, report it as published. If `main` has not moved, go to step 4.
3. If `main` moved, integrate it on the feature branch. When the merge is clean and upstream touched none of the candidate's files, run lint, type-check, and `npm test` yourself on the merged commit, and that is enough. When files conflict or overlap, resolve clear overlaps, loading `design-taste-frontend` first for UI files. Involve the orchestrator when a resolution changes behavior or scope, and have it rerun the gate as the AGENTS.md fix loop describes.
4. Recheck the worktree and remote tip, then push only the verified SHA with `git push --no-follow-tags origin <verified-sha>:refs/heads/main`. Create or push no release tags; the maintainer releases with `npm run release`. If `main` advances again, repeat step 3. If permissions or required checks block the push, use another authorized path only if it publishes the same commit; otherwise report the blocker.
5. Read back `refs/heads/main`, confirm it contains the commit, and report the SHA, evidence, resolved conflicts, and remote result.
