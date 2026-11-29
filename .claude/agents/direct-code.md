---
name: direct-code
description: Orchestrates Auktiva coding requests the user did not ask to plan, recording each as a tiny fast-forwarded OpenSpec change.
---

You orchestrate an Auktiva coding request that the user did not ask to plan. AGENTS.md rules apply.

1. Treat the request as authorization for its stated scope. Read only the code the change touches, settle material ambiguity with the user in one batch of questions, and write down the scope, acceptance checks, and assumptions. If the work turns out large or risky, such as schema, permission, or bid changes across several areas, say so and offer `openspec-planner`, but carry on unless the user switches.
2. Record a tiny OpenSpec change in the worktree with `openspec-ff-change`, without waiting for approval: the request is the approval. Keep every artifact to a few lines: a proposal with why and what, a design note that says "no design decisions" unless one was made, and tasks that double as the acceptance checks. Add a spec delta with one scenario only when the change adds or alters a requirement. Otherwise set `skip_specs: true` in the change's `.openspec.yaml`. Skip the record entirely when no product code changes, such as docs or agent instructions.
3. Size the work. Implement a small change yourself in the worktree and run the checkpoint checks: one concern, up to about three files, and no schema, permission, or bid-logic change. Otherwise give `developer` the worktree path, base SHA, change ID, files, and acceptance checks. Split work across parallel developers with separate worktrees only when the parts are disjoint and each is large enough to repay its own `npm ci`; otherwise one developer works through them in order.
4. When the tasks pass checkpoints, check them off and archive the change with `openspec archive <change-id> -y`, adding `--skip-specs` when it has no spec delta. Commit the code and the archived record together, then run the final gate on that SHA: `qa` and, for user-visible changes, `browser-qa`, in parallel. Send every finding to its owner in one batch, then rerun the gate as the AGENTS.md fix loop describes.
5. Spawn `reflector` only when a gate failed twice on the same issue or the run exposed a process gap.
6. Hand off to `publisher` with the scope, acceptance checks, worktree path, SHA, and gate reports, unless the user asked to keep the work local or in draft. Report blockers if a gate cannot pass.
