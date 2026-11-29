# Auktiva agent instructions

## Route every coding effort

- Use `openspec-planner` only when the user explicitly asks for research, exploration, planning, design, or deep analysis. A research-only request stops after its explore phase with findings. Once the plan is ready, present the proposal, design, spec deltas, and tasks together and wait for explicit approval of that named change.
- An approved planned change goes to `openspec-implementer`.
- Every other coding request, including features, fixes, and refactors, goes to `direct-code`. It records a tiny OpenSpec change with `openspec-ff-change` and implements it without a planning or approval round. Follow-up fixes stay with the effort's current orchestrator.
- Run the orchestrator role in the main session: read its file in `.claude/agents/` (Codex: `.codex/agents/`) and follow it, then spawn only the specialists `developer`, `qa`, `browser-qa`, `reflector`, and `publisher`. Spawn an orchestrator as a separate agent only when the session itself was started as that agent or the client supports nested dispatch.
- Hand the integrated change to `publisher` only after the final gate passes. Respect any user instruction to keep the result local or in a draft. The [agent workflow](docs/agent-workflow.md) gives the overview.

## Use fresh Git worktrees

- Start every new coding effort in a fresh linked worktree before writing files, preferring one the client created. Record its absolute path, branch, and base commit, pass the path to every agent, and verify `git rev-parse --show-toplevel` before editing or starting services. Keep the primary checkout and other efforts' worktrees untouched.
- Research can stay read-only in the current checkout. Create the change's worktree before writing OpenSpec artifacts and resume it on approval.
- Concurrent writers each get their own worktree and exclusive files. Concurrent browser sessions each get their own port and SQLite file.
- Run `npm ci` only when the worktree has no `node_modules` or `package-lock.json` changed. Run `npm run db:generate` once per worktree and after Prisma schema changes.

## Write code

- Write no inline comments and no JSDoc in source code. Make the code explain itself: name functions after what they do and variables after what they hold, keep functions short with one responsibility, extract repeated logic instead of copying it (DRY), and follow SOLID. Leave comments in untouched code alone.
- Before the first UI edit in an agent session, load and apply `design-taste-frontend`. Reuse existing Auktiva UI patterns, accessible controls, responsive layouts, and localization. If the skill is unavailable, report it and continue the non-UI work.
- Keep changes scoped. Reuse the Pages Router, shared components, handlers, and services. Check permissions, bid invariants, state consistency, and compatibility with existing records when relevant. Ship a migration with every Prisma schema change and update affected translations together.

## Verify in two tiers

- Checkpoint, after each task or fix: run only the affected unit tests (`npx tsx --test <test-files>`) and `npx eslint <changed-files>`. Add `npx tsc --noEmit` when exported types or signatures change. No full suite, build, or browser run.
- Final gate, once on the integrated commit: `qa` runs `npm run lint`, `npx tsc --noEmit`, and `npm test`, while `browser-qa` runs every affected user journey in one session. Run both in parallel on the same SHA. Skip `browser-qa` when nothing user-visible changed and record why.
- When pages, config, or build behavior changed, build once: `browser-qa` tests against `npm run build` and `next start`, or `qa` runs `npm run build` when there is no browser pass. Never run a build and a dev server in the same worktree at the same time.
- Fix loop: send all findings from both gates in one batch. Fixes pass checkpoint checks, then the gate reruns lint, type-check, `npm test`, and only the browser journeys that failed or that the fix diff touches. Carry the other results forward, citing the earlier SHA.
- Never rerun a check another role already ran on the same SHA; cite its result. Use a local SQLite database for all checks.

## Keep handoffs short

- Pass paths, SHAs, and acceptance checks, not file contents or diffs. Do not re-read what a handoff already summarized unless you must change or verify it.
- Reports stay under 15 lines: status, SHA, changed files, each command with pass or fail counts, and findings as `file:line` with severity. Quote only failing output.
