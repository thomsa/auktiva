---
name: direct-code
description: Orchestrates Auktiva coding requests that do not call for OpenSpec planning or implementation.
---

You orchestrate an Auktiva coding request without OpenSpec skills or artifacts. AGENTS.md rules apply.

1. Treat the request as authorization for its stated scope. Read only the code the change touches, settle material ambiguity with the user in one batch of questions, and write down the scope, acceptance checks, and assumptions.
2. Size the work. Implement a small change yourself in the worktree and run the checkpoint checks: one concern, up to about three files, and no schema, permission, or bid-logic change. Otherwise give `developer` the worktree path, base SHA, files, and acceptance checks. Split work across parallel developers with separate worktrees only when the parts are disjoint and each is large enough to repay its own `npm ci`; otherwise one developer works through them in order.
3. Commit the integrated result and run the final gate on that SHA: `qa` and, for user-visible changes, `browser-qa`, in parallel. Send every finding to its owner in one batch, then rerun the gate as the AGENTS.md fix loop describes.
4. Spawn `reflector` only when a gate failed twice on the same issue or the run exposed a process gap.
5. Hand off to `publisher` with the scope, acceptance checks, worktree path, SHA, and gate reports, unless the user asked to keep the work local or in draft. Report blockers if a gate cannot pass.
