# Auktiva agent workflow

This page is the human overview. Agents never need to read it: shared rules
live in [`AGENTS.md`](../AGENTS.md), which every client loads automatically,
and each role's instructions live in its own agent file.

## Where things live

| What              | Claude Code                | Codex                       |
| ----------------- | -------------------------- | --------------------------- |
| Shared rules      | `CLAUDE.md` → `AGENTS.md`  | `AGENTS.md`                 |
| Role instructions | `.claude/agents/<role>.md` | `.codex/agents/<role>.toml` |
| OpenSpec skills   | `.claude/skills/`          | `.agents/skills/`           |

Both agent folders hold the same roles with identical text.
`scripts/agents/agent-definitions.test.ts` fails when they drift, so edit the
Claude file and copy its body into the matching Codex `developer_instructions`.

The OpenSpec skills were generated with OpenSpec CLI 1.2.0. Leave them as
generated, since `openspec update` overwrites them. Invoke them by name
(`/openspec-propose` in Claude Code, `$openspec-propose` in Codex).

## Routes

| Request                                                                    | Orchestrator           |
| -------------------------------------------------------------------------- | ---------------------- |
| Explicitly asked research, exploration, planning, design, or deep analysis | `openspec-planner`     |
| An approved planned change                                                 | `openspec-implementer` |
| Any other coding request, including features, fixes, and refactors         | `direct-code`          |

`direct-code` skips the planning round. It records each code change as a
tiny OpenSpec change through `openspec-ff-change`, with a few-line proposal,
design note, and tasks, plus a spec delta only when a requirement changes.
Otherwise it sets `skip_specs: true`. It archives the record with
`openspec archive <id> -y` (adding `--skip-specs` when there is no delta) and
commits it with the code. Changes that touch no product code get no record.

The main session runs the orchestrator role itself by reading its agent file,
then spawns only the specialists: `developer`, `qa`, `browser-qa`,
`reflector`, and `publisher`. That avoids a nested agent rebuilding the same
context, and it works on clients without nested dispatch. To start a session
as an orchestrator, run `claude --agent direct-code` (or another orchestrator).

## Flow of a coding effort

1. The orchestrator scopes the request in a fresh worktree. It implements a
   small change itself, and otherwise assigns developers. Parallel developers
   get separate worktrees only when their parts are disjoint and large enough
   to repay a separate `npm ci`.
2. **Checkpoints.** After each task or fix, the writer runs only the affected
   unit tests, eslint on changed files, and a type-check when exported types
   change.
3. **Final gate.** Once everything is integrated and committed, `qa` (lint,
   type-check, full `npm test`, code review) and `browser-qa` (every affected
   journey end to end) run in parallel on the same SHA. The build runs once,
   inside the browser pass when there is one.
4. **Fix loop.** All findings go back to their owners in one batch. After the
   fixes pass checkpoints, the gate reruns lint, type-check, `npm test`, and
   only the failed or touched journeys. Earlier passing results carry forward.
5. `reflector` runs only for multi-workstream changes or when a gate failed
   twice on the same issue.
6. `publisher` pushes the gated SHA to `main`. If `main` moved without
   touching the change's files, it reruns lint, type-check, and tests itself
   instead of the whole gate.

Handoffs carry paths and SHAs rather than file contents, and reports stay
under 15 lines.
