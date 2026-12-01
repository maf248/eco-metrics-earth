## Why

Agents run the whole E2E suite (741 tests in five browser projects) and Jest with coverage over and over on a 4-core machine. The E2E suite already runs complete in CI, in 4 shards, on every push. A `retain-on-failure` trace is also recorded for every local test and discarded when it passes.

## What Changes

- Local runs are scoped to the change: affected E2E specs on `chromium-desktop`, no trace, stop after 3 failures, rerun only the failures, then one complete scoped run.
- Intermediate Jest runs are targeted and without coverage. The closing gate keeps the full `npm run test` with its thresholds.
- Render or layout changes also run the `@smoke` tests of the affected specs in every project.
- Cross-cutting changes, or an unclear scope, still run the full suite locally once.
- One heavy run at a time.
- A change is merged only after CI is green.

## Non-Goals

- No change to CI, `playwright.config.ts`, `jest.config.cjs`, thresholds, workers or tests.
- No GPU rendering and no production-build E2E.

## Capabilities

### Modified Capabilities

- `pre-push-quality-gate`: the scope of the E2E run in the SDD Validate step.

## Impact

Documentation and agent prompts only: `AGENTS.md` and the `tester`, `coder` and `reviewer` prompts in `.claude/agents/` and `.opencode/agents/`. A regression outside the affected specs can surface in CI instead of locally.
