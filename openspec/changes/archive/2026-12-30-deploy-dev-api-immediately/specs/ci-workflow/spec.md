# Spec Delta

## MODIFIED Requirements

### Requirement: The CI job name is a stable contract

The CI workflow (`.github/workflows/ci.yml`) SHALL keep exactly one job named `Format, Lint, Typecheck, Build & Test`, with job id `ci`. It is the gate job: it does no verification of its own, and it concludes from the verification jobs `checks` and `e2e` (see "The gate job concludes from the verification jobs"). That name is consumed by the Vercel Deployment Check (see capability `web-production-deploy-gate`), by the production deploy and by the docs-only E2E detector. It SHALL NOT be renamed without updating the Vercel setting in the same change. The workflow SHALL carry a YAML comment next to the job name stating this contract. No other job in any workflow SHALL reuse that name, and job names SHALL be unique across workflows, because Vercel identifies checks by job name. The verification jobs SHALL have their own distinct names.

#### Scenario: Contract is visible where it can be broken

- **WHEN** a developer opens `ci.yml` to edit the CI job
- **THEN** a comment adjacent to `name: Format, Lint, Typecheck, Build & Test` states that Vercel Deployment Checks and the production deploy depend on the name

#### Scenario: Job names are unique

- **WHEN** all job names across `.github/workflows/*.yml` (and the jobs of called workflows) are listed
- **THEN** `Format, Lint, Typecheck, Build & Test` appears once and no two workflows define a job with the same name
- **AND** each E2E shard reports a distinct name that contains its shard index

### Requirement: The gate job concludes from the verification jobs

The gate job `ci` SHALL declare `needs: [checks, e2e]`. Its condition SHALL be:

```yaml
if: ${{ always() && (github.ref == 'refs/heads/main' || !contains(needs.*.result, 'cancelled')) }}
```

- The job SHALL have a single step. That step fails unless both `needs.checks.result` and `needs.e2e.result` are `success`, and it prints each result.
- The results SHALL be passed to the step through `env`, never interpolated into the script.
- The job SHALL NOT check out the repository.

#### Scenario: All verification jobs pass

- **GIVEN** `checks` and every shard concluded `success`
- **WHEN** the gate job runs
- **THEN** it concludes `success` and, on `main`, the production deploy job that needs it may start

#### Scenario: A verification job fails

- **GIVEN** the unit tests in `checks` fail, or a shard fails
- **WHEN** the gate job runs
- **THEN** it concludes `failure` and names the failed job's result
- **AND** on `main` the production deploy job is skipped and the Vercel production deployment stays held

#### Scenario: Superseded run off main

- **GIVEN** a run on `develop` whose verification jobs were cancelled by a newer push
- **WHEN** the gate job is evaluated
- **THEN** it is `skipped`, and the development deploy of that run, which does not need it, goes on

#### Scenario: Cancelled run on main

- **GIVEN** a run on `main` whose verification jobs were cancelled by hand
- **WHEN** the gate job is evaluated
- **THEN** it runs and concludes `failure`, so production is not promoted

### Requirement: CI concurrency is scoped to the CI job

The CI workflow SHALL NOT declare a workflow-level `concurrency` block. Each verification job SHALL declare its own job-level `concurrency` with `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`:

- `checks`: group `${{ github.workflow }}-${{ github.ref }}`.
- each `e2e` shard: group `${{ github.workflow }}-e2e-${{ matrix.shard }}-${{ github.ref }}`. The shard index is in the key, so the shards of one run never cancel each other.

A newer push to the same non-`main` ref therefore supersedes the running verification jobs, and runs on `main` are never cancelled. The gate job `ci` and the API deploy jobs SHALL NOT be subject to these cancellation groups, so a newer push can never cancel a deploy that is already running.

#### Scenario: Superseded CI run is cancelled

- **GIVEN** a CI run in progress on `feature/x`
- **WHEN** a newer push to `feature/x` starts another run
- **THEN** the older run's `checks` job and E2E shards are cancelled
- **AND** the older run's gate job is skipped, not failed

#### Scenario: Main is never cancelled

- **GIVEN** a CI run in progress on `main`
- **WHEN** a newer push to `main` starts another run
- **THEN** both runs' verification jobs and gate jobs run to completion

#### Scenario: A running deploy survives a newer push

- **GIVEN** the deploy job of a run for commit A is executing on `develop`
- **WHEN** commit B is pushed to `develop` and its CI jobs start
- **THEN** the deploy job for A is not cancelled
- **AND** B's deploy job waits in the `deploy-api-development` group after A finishes

### Requirement: The CI job runs in the official Playwright container

The verification jobs `checks` and `e2e` SHALL run with `container.image` set to `mcr.microsoft.com/playwright:v<version>-noble`, where `<version>` equals the pinned `@playwright/test` version, and with `--init --ipc=host` as container options.

- The container SHALL be declared once, as a YAML anchor on the `checks` job (`container: &playwright-container`), and reused by `e2e` through an alias (`container: *playwright-container`). The image tag is then a single literal.
- Neither job SHALL run `playwright install` or install OS packages with `apt`.
- Both jobs SHALL set `HOME=/root` (Playwright's CI guidance for Firefox in containers) and declare a job `timeout-minutes`. The `E2E` step SHALL also declare its own `timeout-minutes`.
- No step of these jobs SHALL require a Docker daemon; the API image is built by the separate `api-image` job.
- The gate job `ci` SHALL run on `ubuntu-latest` without a container.

#### Scenario: No apt or browser download in CI

- **GIVEN** a CI run on any branch
- **WHEN** the job logs are inspected
- **THEN** there is no `Install Playwright browsers` step and no `apt` or `playwright install` output
- **AND** the E2E shards together run the chromium, firefox and webkit projects successfully

#### Scenario: Gate behavior is preserved

- **WHEN** `.github/workflows/ci.yml` is read
- **THEN** the job `ci` is still named `Format, Lint, Typecheck, Build & Test` with the contract comment
- **AND** `deploy-api-production` needs `ci` and `api-image`, and `deploy-api-development` needs no job

#### Scenario: Existing CI steps work inside the container

- **WHEN** the verification jobs run in the container
- **THEN** in `checks`, checkout (with `fetch-depth: 0`), `npm ci`, the format check, lint, typecheck, build, the API prune and `npm ci --dry-run` guard, and the unit tests all pass
- **AND** in each shard, checkout, `npm ci` and E2E all pass
