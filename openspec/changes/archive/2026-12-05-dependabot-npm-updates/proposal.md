# Proposal: Dependabot for npm packages

## Why

Dependabot covers only the base image and the GitHub Actions. Package updates are reviewed by hand with `npm outdated`, so they are done late and in no fixed rhythm. Adding the `npm` ecosystem turns that review into a weekly, predictable flow of PRs against `develop`, without weakening the rules that make some upgrades risky: exact pinned versions, core toolchain majors needing a spec, `@types/node` matching the Node 24 runtime, and the Playwright container tag matching `@playwright/test`.

## What Changes

- Add the `npm` ecosystem to `.github/dependabot.yml`: weekly on Wednesday, against `develop`, `chore(deps)` prefix, at most 10 open PRs, `directory: /` (the root lockfile covers every workspace), `versioning-strategy: increase` so exact versions stay exact.
- One grouped PR per week for minor and patch updates (`minor-and-patch`).
- Majors one PR per package, except lockstep families (`@sentry/*`, `@commitlint/*`), grouped so one major arrives as one usable PR.
- Core toolchain majors (NX, Next.js, NestJS, React, TypeScript, ESLint, Jest) grouped per family in groups named `toolchain-*`, and marked automatically by a new workflow: label `spec-required`, an explanatory comment and conversion to draft, so they are not merged from the Dependabot PR and go through an OpenSpec change.
- Ignore `@types/node` majors and keep `@playwright/test` out of the weekly group, so the weekly PR stays green.
- Pin the behavior with a Jest contract test and document it in `AGENTS.md`.

## Non-Goals

- No auto-merge, no auto-approve, no Dependabot automerge workflow: every PR is merged by a human after green CI.
- No Dependabot security-fix PRs: they stay disabled (they target `main`); alerts remain as they are.
- No change to the `docker` and `github-actions` entries.
- No target for the pruned API lockfile under `apps/api/dist` (gitignored build output) and no second `npm` entry per workspace.
- No removal of `legacy-peer-deps=true` from `.npmrc`.
- No automation of the Playwright container tag bump in `ci.yml`; the existing CI step already names the tag to use.
- No package list inside the workflow: the `toolchain-` group prefix is the only link.
- No creation of the `spec-required` label by the workflow (it would need Issues write permission); a maintainer creates it once.
- No actual upgrade of any package in this change.

## Impact

- `.github/dependabot.yml`: new `npm` entry.
- `.github/workflows/dependabot-spec-required.yml`: new workflow (not a required check; never deploys or pushes).
- `apps/api/__tests__/scripts/dependabot-config.test.ts`: new contract test; `apps/api/package.json` gets the two files in the `test` target inputs so Nx invalidates the cache when they change.
- `AGENTS.md`: "Dependency Management" and "CI/CD gates" updated.
- `ROADMAP.md`: the npm-Dependabot item is removed and the following items renumbered.
- Repository setting (manual, once): the `spec-required` label.
- Capability `dependency-updates`: one requirement modified, nine added.
- Operational: a weekly PR to review, plus individual major PRs (up to 10 open at once).
