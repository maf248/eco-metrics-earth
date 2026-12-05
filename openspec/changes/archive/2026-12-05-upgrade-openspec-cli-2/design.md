# Design

## CLI compatibility (verified before the upgrade)

Run with OpenSpec 2.3.0 against the repository as it is, without `openspec update`:

- `openspec validate --specs --no-interactive` and `openspec validate --archived --no-interactive`
  (the two pre-push commands) pass with the same totals as 1.17.0.
- `openspec list --json` still returns `changes[].completedTasks` and `changes[].totalTasks`, the
  fields `.husky/pre-commit` reads; the output gains a `root` object, which the hook ignores.
- `openspec archive <change> --yes` keeps its flags. Its help now says the deterministic CLI merge
  is "in maintenance mode" and still supported.
- Node: 2.3.0 requires `>=22.20.0`; the project runs Node 24 (`.nvmrc`, CI).

## Why the agent skills stay on 1.x

OpenSpec 2.0 removed the `/opsx:*` commands and moved the skills to `.agents/skills/`.
`openspec update --force` on this repository would add `.agents/skills/openspec*` with
`.claude/skills/` links, and delete `.opencode/command/opsx-*.md` and four
`.opencode/skills/openspec-*` skills. The new archive skill merges deltas with the agent and moves
the folder with `mv`. The project does the opposite on purpose: its archive command and skill call
`npx openspec archive <change> --yes`, required by the `openspec-cli` spec and `AGENTS.md`.

The CLI upgrade does not need the skills migration, so this change keeps the repository's
commands and skills as they are. Adopting the 2.x skills is left to a separate decision.

## Override removal

With `cross-spawn@^7` removed from `overrides`, `npm install` resolves every `^7` range to the
latest 7.x (`7.1.2` or later), and OpenSpec 2.3.0 asks for `7.1.2` exactly. Check with
`npm ls cross-spawn` (no version below `7.1.2`) and `npm audit` (no `cross-spawn` advisory).
