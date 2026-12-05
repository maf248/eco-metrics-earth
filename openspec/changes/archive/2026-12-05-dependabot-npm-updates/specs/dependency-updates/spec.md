## MODIFIED Requirements

### Requirement: Dependabot keeps the base image digest and the GitHub Actions current

A `.github/dependabot.yml` file SHALL exist with `version: 2` and exactly three `updates` entries, all with `directory: "/"`, a `weekly` schedule, `target-branch: develop` and `commit-message.prefix: "chore(deps)"`:

- `docker`, for the root `Dockerfile` base image;
- `github-actions`, for the actions referenced in `.github/workflows/*`, with a single group matching every action (`patterns: ["*"]`);
- `npm`, for the package manifests, as specified by the npm requirements of this capability.

No other ecosystem SHALL be configured. The `chore` type SHALL be used (not `fix`): it is allowed by `commitlint.config.js` and is not releasable, so dependency bumps do not cut releases.

#### Scenario: Configuration covers the three agreed ecosystems

- **GIVEN** the repository at the commit that implements this change
- **WHEN** `.github/dependabot.yml` is read
- **THEN** `updates` contains exactly one `docker` entry, one `github-actions` entry and one `npm` entry, all with directory `/`, a weekly interval, `target-branch: develop` and commit prefix `chore(deps)`
- **AND** no other ecosystem is present

#### Scenario: Outdated actions arrive in one PR against develop

- **GIVEN** two or more actions referenced in `.github/workflows/*` have newer versions
- **WHEN** the weekly Dependabot run executes
- **THEN** a single PR updates all of them
- **AND** its base branch is `develop` and its title starts with `chore(deps):`

## ADDED Requirements

### Requirement: Dependabot keeps the npm packages current with exact versions

The `npm` entry SHALL use `directory: "/"` (the single root lockfile covers the `apps/*` and `packages/*` workspaces), a `weekly` schedule on `wednesday`, `target-branch: develop`, `commit-message.prefix: "chore(deps)"`, `open-pull-requests-limit: 10` and `versioning-strategy: increase`, so the exact versions pinned in every `package.json` stay exact. The pruned API lockfile under `apps/api/dist` is a gitignored build output and SHALL NOT be targeted.

#### Scenario: npm entry carries the agreed schedule and limits

- **GIVEN** the repository at the commit that implements this change
- **WHEN** the `npm` entry of `.github/dependabot.yml` is read
- **THEN** it has directory `/`, interval `weekly` on `wednesday`, `target-branch: develop`, prefix `chore(deps)`, `open-pull-requests-limit: 10` and `versioning-strategy: increase`

#### Scenario: A bump keeps the version exact

- **GIVEN** a package pinned to an exact version in a workspace `package.json`
- **WHEN** Dependabot opens a PR for a newer version
- **THEN** the manifest holds the new exact version, without `^` or `~`
- **AND** the root `package-lock.json` is updated in the same PR

---

### Requirement: Minor and patch npm updates arrive in one weekly PR

The `npm` entry SHALL define a group `minor-and-patch` with `patterns: ["*"]`, `update-types: ["minor", "patch"]` and `exclude-patterns` listing `@playwright/test`. The group SHALL NOT include major updates. `@playwright/test` is excluded because its version must equal the Playwright container tag in `ci.yml` (checked by `scripts/check-playwright-image.mjs`): a bump of it fails CI until the tag changes in the same PR, so it arrives as its own PR instead of turning the weekly batch red.

#### Scenario: Weekly batch of minors and patches

- **GIVEN** several npm packages have newer minor or patch versions
- **WHEN** the weekly Dependabot run executes
- **THEN** a single PR updates all of them, against `develop`, with a title starting with `chore(deps):`

#### Scenario: Playwright stays out of the weekly batch

- **GIVEN** `@playwright/test` has a newer minor or patch version
- **WHEN** the weekly Dependabot run executes
- **THEN** it is not part of the `minor-and-patch` PR
- **AND** it arrives as its own PR, where the `Verify Playwright image matches @playwright/test` CI step names the tag to use

---

### Requirement: Major npm updates arrive one PR per package, grouped only for lockstep families

Major updates SHALL NOT be part of the `minor-and-patch` group. Each major update SHALL arrive as its own PR, except packages released in lockstep, which SHALL be grouped per family with `update-types: ["major"]` so one major arrives as one usable PR: `@sentry/*` and `@commitlint/*`.

#### Scenario: A single package has a major

- **GIVEN** a package outside any family group has a new major version
- **WHEN** the weekly Dependabot run executes
- **THEN** it opens one PR for that package alone

#### Scenario: A lockstep family has a major

- **GIVEN** `@sentry/nestjs` and `@sentry/nextjs` both have a new major version
- **WHEN** the weekly Dependabot run executes
- **THEN** a single PR updates both

---

### Requirement: Core toolchain majors are grouped per family

The `npm` entry SHALL define one group per core toolchain family, each named with the `toolchain-` prefix and with `update-types: ["major"]`, so a major of one family arrives as one PR that can be recognized by its group name.

#### Scenario: Toolchain families are configured

- **WHEN** the `npm` entry of `.github/dependabot.yml` is read
- **THEN** it has the groups `toolchain-nx` (`nx`, `@nx/*`), `toolchain-next` (`next`, `@next/*`) and `toolchain-nestjs` (`@nestjs/*`)
- **AND** `toolchain-react` (`react`, `react-dom`, `@types/react`, `@types/react-dom`) and `toolchain-typescript` (`typescript`)
- **AND** `toolchain-eslint` (`eslint`, `@eslint/*`, `typescript-eslint`, `@typescript-eslint/*`) and `toolchain-jest` (`jest`, `jest-*`, `@types/jest`, `ts-jest`, `babel-jest`)
- **AND** every one of them has `update-types: ["major"]`

---

### Requirement: Core toolchain major PRs are marked as needing a spec

A workflow `.github/workflows/dependabot-spec-required.yml` SHALL mark every Dependabot PR whose `dependency-group` starts with `toolchain-` when it is opened or reopened against `develop`: it adds the label `spec-required`, posts a comment saying the PR must not be merged and an OpenSpec change must be opened for the upgrade, and converts the PR to draft, in that order. The `toolchain-` prefix SHALL be the single source of truth: the workflow SHALL hold no package list.

#### Scenario: Toolchain major PR is marked

- **GIVEN** a Dependabot PR from a group named `toolchain-next` is opened against `develop`
- **WHEN** the `dependabot-spec-required` workflow runs
- **THEN** the PR gets the label `spec-required`
- **AND** a comment states that it is a core toolchain major, must not be merged and needs an OpenSpec change
- **AND** the PR is converted to draft

#### Scenario: Other PRs are not marked

- **GIVEN** a Dependabot PR from the `minor-and-patch` group, a lockstep family group or an ungrouped package is opened against `develop`
- **WHEN** the `dependabot-spec-required` workflow runs
- **THEN** the PR gets no label and no comment and stays ready for review

#### Scenario: A failing draft conversion is not silent

- **GIVEN** the label and the comment were applied
- **WHEN** converting the PR to draft fails
- **THEN** the workflow run fails and the label stays on the PR

---

### Requirement: Dependabot never proposes a Node typings major

The `npm` entry SHALL ignore semver-major updates of `@types/node` (`dependency-name: "@types/node"`, `update-types: ["version-update:semver-major"]`), because `@types/node` must match the Node 24 runtime required by `.nvmrc`. Minor and patch updates within the 24 line remain allowed.

#### Scenario: Newer typings major is not proposed

- **GIVEN** a newer major of `@types/node` exists
- **WHEN** Dependabot runs its npm update
- **THEN** it does not open a PR that changes the `@types/node` major

#### Scenario: Typings patch within the 24 line is proposed

- **GIVEN** a newer `24.x` version of `@types/node` exists
- **WHEN** the weekly Dependabot run executes
- **THEN** it is part of the `minor-and-patch` PR

---

### Requirement: The marking workflow runs without PR code and with minimal privileges

`.github/workflows/dependabot-spec-required.yml` SHALL trigger on plain `pull_request` (types `opened` and `reopened`, branches `develop`), never `pull_request_target`, and SHALL NOT check out any code, so no PR code runs. It SHALL declare top-level `permissions: {}` and grant its single job only `pull-requests: write`.

#### Scenario: Workflow posture is fixed

- **WHEN** `.github/workflows/dependabot-spec-required.yml` is read
- **THEN** it uses the `pull_request` trigger and not `pull_request_target`
- **AND** it contains no `actions/checkout` step
- **AND** its only granted permission is `pull-requests: write`

---

### Requirement: The marking workflow acts only on Dependabot PRs and keeps values out of scripts

The marking job SHALL run only when both `github.actor` and the PR author are `dependabot[bot]`, SHALL have a timeout and a per-PR `concurrency` group, SHALL read the group with `dependabot/fetch-metadata`, and SHALL pass every value to scripts through `env`, never by interpolating `${{ }}` inside `run`.

#### Scenario: Script values come from env

- **WHEN** the `run` scripts of `.github/workflows/dependabot-spec-required.yml` are read
- **THEN** none contains `${{`

#### Scenario: Human-authored PRs are skipped

- **GIVEN** a PR not authored by `dependabot[bot]`, or reopened by a human
- **WHEN** the `pull_request` event fires
- **THEN** the job is skipped and nothing is labelled, commented or converted to draft

---

### Requirement: The spec-required label exists before the workflow needs it

The label `spec-required` SHALL exist in the repository, created once by a maintainer with `gh api -X POST repos/{owner}/{repo}/labels`, because the marking workflow has no permission to create labels.

#### Scenario: Label is present

- **WHEN** the repository labels are listed
- **THEN** `spec-required` is among them
