## REMOVED Requirements

### Requirement: Core toolchain major PRs are marked as needing a spec

**Reason**: The Actions `GITHUB_TOKEN` cannot convert a PR to draft (`Resource not accessible by integration (convertPullRequestToDraft)`), so the requirement and its draft scenario cannot hold.

**Migration**: Replaced by "Core toolchain major PRs are labelled and commented", which keeps the label and the comment and drops the draft conversion.

## MODIFIED Requirements

### Requirement: The marking workflow acts only on Dependabot PRs and keeps values out of scripts

The marking job SHALL run only when both `github.actor` and the PR author are `dependabot[bot]`, SHALL have a timeout and a per-PR `concurrency` group, SHALL read the group with `dependabot/fetch-metadata`, and SHALL pass every value to scripts through `env`, never by interpolating `${{ }}` inside `run`.

#### Scenario: Script values come from env

- **WHEN** the `run` scripts of `.github/workflows/dependabot-spec-required.yml` are read
- **THEN** none contains `${{`

#### Scenario: Human-authored PRs are skipped

- **GIVEN** a PR not authored by `dependabot[bot]`, or reopened by a human
- **WHEN** the `pull_request` event fires
- **THEN** the job is skipped and nothing is labelled or commented

## ADDED Requirements

### Requirement: Core toolchain major PRs are labelled and commented

`.github/workflows/dependabot-spec-required.yml` SHALL mark every Dependabot PR whose `dependency-group` starts with `toolchain-`, when opened or reopened against `develop`, by adding the label `spec-required` and then posting a comment that the PR must not be merged and needs an OpenSpec change. It SHALL NOT convert the PR to draft, and SHALL hold no package list: the `toolchain-` prefix is the single source of truth.

#### Scenario: Toolchain major PR is marked

- **GIVEN** a Dependabot PR from a group named `toolchain-next` is opened against `develop`
- **WHEN** the `dependabot-spec-required` workflow runs
- **THEN** the PR gets the label `spec-required`
- **AND** a comment states that it is a core toolchain major, must not be merged and needs an OpenSpec change
- **AND** the run succeeds and the PR is not converted to draft

#### Scenario: Other PRs are not marked

- **GIVEN** a Dependabot PR from the `minor-and-patch` group, a lockstep family group or an ungrouped package is opened against `develop`
- **WHEN** the `dependabot-spec-required` workflow runs
- **THEN** the PR gets no label and no comment and stays ready for review

#### Scenario: A failing comment is not silent

- **GIVEN** the label was applied
- **WHEN** posting the comment fails
- **THEN** the workflow run fails and the label stays on the PR

#### Scenario: The workflow has no draft conversion

- **WHEN** `.github/workflows/dependabot-spec-required.yml` is read
- **THEN** it contains no `gh pr ready` and no `--undo`
- **AND** the label call comes before the comment call

### Requirement: Dependabot never proposes updates blocked upstream

The `npm` entry SHALL ignore, besides the `@types/node` major: semver-major of `semantic-release`, `conventional-changelog-conventionalcommits` and `keyv`, and semver-minor and semver-patch of `@sentry/*`. Each ignore SHALL carry a YAML comment with the reason and the condition to remove it. Sentry majors, TypeScript majors and `@google-cloud/storage` SHALL NOT be ignored. Ignores SHALL live in `.github/dependabot.yml`, not in `@dependabot ignore` comments.

#### Scenario: Blocked majors are not proposed

- **GIVEN** newer majors of `semantic-release`, `conventional-changelog-conventionalcommits` and `keyv` exist
- **WHEN** the weekly Dependabot run executes
- **THEN** no PR is opened for any of them

#### Scenario: Sentry minors and patches are held

- **GIVEN** a newer minor or patch of `@sentry/nextjs` or `@sentry/nestjs` exists
- **WHEN** the weekly Dependabot run executes
- **THEN** it is not part of the `minor-and-patch` PR and no PR is opened for it

#### Scenario: Sentry majors still arrive

- **GIVEN** a new major of `@sentry/*` exists
- **WHEN** the weekly Dependabot run executes
- **THEN** a single `major-sentry` PR is opened

#### Scenario: Unblocked packages still arrive

- **GIVEN** a TypeScript major or a new `@google-cloud/storage` major exists
- **WHEN** the weekly Dependabot run executes
- **THEN** a PR is opened for it (TypeScript in the `toolchain-typescript` group, marked `spec-required`)

#### Scenario: The ignore set is pinned

- **WHEN** the `ignore` block of the `npm` entry of `.github/dependabot.yml` is read
- **THEN** its `dependency-name` values are exactly `@types/node`, `semantic-release`, `conventional-changelog-conventionalcommits`, `keyv` and `@sentry/*`
- **AND** the first four have `update-types: ['version-update:semver-major']`
- **AND** `@sentry/*` has `['version-update:semver-minor', 'version-update:semver-patch']`
