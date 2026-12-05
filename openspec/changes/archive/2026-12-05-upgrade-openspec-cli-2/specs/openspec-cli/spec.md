## MODIFIED Requirements

### Requirement: OpenSpec CLI is installed as a pinned root devDependency

The root `package.json` devDependencies SHALL pin `@fission-ai/openspec` on **OpenSpec 2** at one exact version (no `^` or `~`; the version in use is the one in the root `package.json`), and the `openspec` binary SHALL resolve locally via `npx openspec` after `npm install`, with no network access required. The unrelated bare npm package `openspec` (a 0.0.0 placeholder) SHALL NOT be installed.

#### Scenario: Fresh install resolves the CLI offline

- **GIVEN** the repository with `@fission-ai/openspec` 2.x in root devDependencies and `npm install` completed
- **WHEN** `npx openspec --version` (or `npx openspec list`) is run with no network access
- **THEN** the locally installed binary SHALL answer without downloading anything

#### Scenario: The pin is exact

- **WHEN** the root `package.json` devDependencies are read
- **THEN** `@fission-ai/openspec` SHALL appear at one exact 2.x version with no `^` or `~` range, and no app-level `package.json` SHALL declare it

### Requirement: Pre-commit hook reports OpenSpec change status from the installed CLI

The warning-only OpenSpec status block in `.husky/pre-commit` SHALL read `completedTasks` and `totalTasks` from the `changes` entries of `openspec list --json` output (the field names of the installed CLI) and SHALL never block a commit: any failure in the block, including missing or malformed CLI output, SHALL leave the commit proceeding.

#### Scenario: Pending tasks produce an informational warning only

- **GIVEN** an active change with pending tasks
- **WHEN** the pre-commit hook runs
- **THEN** the block SHALL print the informational "Open specs with pending tasks" warning with the change's real completed/total task counts, and the commit SHALL proceed

#### Scenario: Completed-but-not-archived changes produce the archive hint

- **GIVEN** an active change with all tasks complete
- **WHEN** the pre-commit hook runs
- **THEN** the block SHALL print the "Specs completed but NOT archived" warning with the archive hint, and the commit SHALL proceed

#### Scenario: The block never blocks a commit

- **WHEN** the pre-commit hook runs in any repository state, including no active changes, malformed CLI output, or CLI failure
- **THEN** the block SHALL NOT cause a non-zero exit of the hook
