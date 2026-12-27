## MODIFIED Requirements

### Requirement: Dependabot never proposes updates blocked upstream

The `npm` entry SHALL ignore the majors of `@types/node`, `semantic-release`, `@semantic-release/*`, `conventional-changelog-conventionalcommits` and `keyv`, `typescript` 7 and later, and the minors and patches of `@sentry/*`. Each ignore SHALL carry a YAML comment with the reason and the condition to remove it. Sentry majors, TypeScript majors below 7 and `@google-cloud/storage` SHALL NOT be ignored. Ignores SHALL live in `.github/dependabot.yml`, not in `@dependabot ignore` comments.

#### Scenario: Blocked majors are not proposed

- **GIVEN** newer majors of `semantic-release`, `@semantic-release/*`, `conventional-changelog-conventionalcommits` and `keyv` exist
- **WHEN** the weekly Dependabot run executes
- **THEN** no PR is opened for any of them

#### Scenario: TypeScript 7 is held

- **GIVEN** a TypeScript 7 or later release exists
- **WHEN** the weekly Dependabot run executes
- **THEN** no PR is opened for it

#### Scenario: Sentry minors and patches are held

- **GIVEN** a newer minor or patch of `@sentry/nextjs` or `@sentry/nestjs` exists
- **WHEN** the weekly Dependabot run executes
- **THEN** it is not part of the `minor-and-patch` PR and no PR is opened for it

#### Scenario: Sentry majors still arrive

- **GIVEN** a new major of `@sentry/*` exists
- **WHEN** the weekly Dependabot run executes
- **THEN** a single `major-sentry` PR is opened

#### Scenario: Unblocked packages still arrive

- **GIVEN** a TypeScript major below 7 or a new `@google-cloud/storage` major exists
- **WHEN** the weekly Dependabot run executes
- **THEN** a PR is opened for it (TypeScript in the `toolchain-typescript` group, marked `spec-required`)

#### Scenario: The ignore set is pinned

- **WHEN** the `ignore` block of the `npm` entry of `.github/dependabot.yml` is read
- **THEN** its `dependency-name` values are exactly `@types/node`, `semantic-release`, `@semantic-release/*`, `conventional-changelog-conventionalcommits`, `keyv`, `typescript` and `@sentry/*`
- **AND** the first five have `update-types: ['version-update:semver-major']`
- **AND** `typescript` has `versions: ['>= 7.0.0']`, the only `versions` entry of the block
- **AND** `@sentry/*` has `['version-update:semver-minor', 'version-update:semver-patch']`
