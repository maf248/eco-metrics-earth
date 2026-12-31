# Spec Delta

## ADDED Requirements

### Requirement: Automatic API deploys run only as jobs of the CI workflow

The automatic API deploys SHALL run only as two jobs of `.github/workflows/ci.yml` that call `./.github/workflows/deploy-api.yml`: one for pushes to `main` with `target: production` and one for pushes to `develop` with `target: development`. Each SHALL grant only `contents: read` and `id-token: write`, SHALL NOT inherit secrets, and SHALL build the image from the pushed commit (image tag = `github.sha`).

#### Scenario: Other refs and pull requests never deploy

- **GIVEN** a push to a branch other than `develop` or `main`, or a pull request
- **WHEN** the CI workflow runs
- **THEN** both deploy jobs are skipped

#### Scenario: Each branch deploys only its own service

- **WHEN** a commit is pushed to `develop` or to `main`
- **THEN** only the deploy job of that branch runs, and the other one is skipped

#### Scenario: Release commits never deploy on their own

- **WHEN** `release.yml` pushes a commit that carries `[skip ci]`
- **THEN** no CI run starts and no deploy job runs for it

#### Scenario: Repository variables resolve inside the called workflow

- **GIVEN** the required repository variables are set
- **WHEN** the deploy workflow runs as a called workflow
- **THEN** the pre-flight step finds all of them

### Requirement: Production API deploys wait for the CI gate and the image build

The production deploy job SHALL need both the CI gate job `Format, Lint, Typecheck, Build & Test` and the image build job `Build API image (no push)` of the same run. If either one fails, is cancelled or is skipped, the production deploy SHALL NOT run.

#### Scenario: Green CI on main deploys the production service

- **GIVEN** a push to `main` (the merge commit of a `develop` to `main` pull request)
- **WHEN** the CI gate job and the image build job both conclude `success`
- **THEN** the production deploy job starts for the same commit, targeting `eco-metrics-api`

#### Scenario: Red CI never deploys production

- **GIVEN** a push to `main` whose CI gate job fails (format, lint, typecheck, build, test, E2E or the lockfile guard)
- **WHEN** the workflow run finishes
- **THEN** the production deploy job is skipped, no image is pushed and no revision is created

#### Scenario: Failed image build blocks the production deploy

- **GIVEN** a push to `main` whose image build job fails
- **WHEN** the workflow run finishes
- **THEN** the production deploy job is skipped and no revision is created

#### Scenario: An image build that had nothing to build does not block the deploy

- **GIVEN** a push to `main` that touches only `apps/web/`
- **WHEN** the CI gate job and the image build job both conclude `success`, the latter with its build steps skipped
- **THEN** the production deploy job runs and its own change detection decides whether to deploy

#### Scenario: The CI check of Vercel does not include the image build

- **WHEN** Vercel evaluates the CI Deployment Check of a commit
- **THEN** it depends only on the job `Format, Lint, Typecheck, Build & Test`

### Requirement: Development API deploys start with the push

The development deploy job SHALL NOT need any other job: it SHALL start as soon as the CI run of a push to `develop` starts, in parallel with the verification jobs, so the development API is ready at about the same time as the Vercel preview of that commit. The outcome of the verification jobs SHALL NOT start, hold back or cancel it.

#### Scenario: Push to develop deploys without waiting

- **GIVEN** a push to `develop` that changes an API input
- **WHEN** its CI run starts
- **THEN** the development deploy job starts while the verification jobs are still running
- **AND** it builds and deploys that commit to `eco-metrics-api-dev`

#### Scenario: Red verification on develop does not hold the development API

- **GIVEN** a push to `develop` whose lint, unit tests or E2E fail
- **WHEN** the workflow run finishes
- **THEN** the CI gate job reports the failure as before
- **AND** the development service may already serve that commit, while production is untouched

#### Scenario: A commit that cannot run never replaces the development API

- **GIVEN** a push to `develop` whose API image does not build, or whose container does not pass the startup probe
- **WHEN** the development deploy job runs
- **THEN** the job fails and the previous revision keeps serving traffic

#### Scenario: Consecutive pushes end on the newest commit

- **GIVEN** a development deploy running for commit A and a newer push of commit B
- **WHEN** B's CI run starts and cancels A's verification jobs
- **THEN** A's deploy is not cancelled, B's deploy waits for it and then runs, and the service ends serving B

## MODIFIED Requirements

### Requirement: Deploy workflow is reusable, manually triggerable, and serializes deploys

`.github/workflows/deploy-api.yml` SHALL exist and SHALL be a **reusable workflow**: it SHALL declare `on: workflow_call` (invoked only by the deploy jobs of the CI workflow — see "Automatic API deploys run only as jobs of the CI workflow") and `on: workflow_dispatch` (manual deploys, used for first deploys and for ad-hoc redeploys). It SHALL NOT declare a `push` or `pull_request` trigger and SHALL NOT use `workflow_run`. Both triggers SHALL declare a required `target` input whose value is `production` or `development` (`type: string` for `workflow_call`, `type: choice` defaulting to `development` for `workflow_dispatch`). The target is the single source of the deploy environment: `production` deploys the Cloud Run service `eco-metrics-api` and `development` deploys `eco-metrics-api-dev`; any other value SHALL fail the workflow before any GCP call. The mapping from target to service name and CORS variables SHALL live in one place in the workflow. The former `paths:` filter is replaced by in-workflow change detection (see "Automatic deploys are skipped when nothing api-affecting changed since the deployed commit"). A `workflow_dispatch` run SHALL always build and deploy the dispatched ref's HEAD, skipping change detection; it runs the workflow YAML of the ref it is dispatched from. A `production` run (dispatched or called) SHALL be accepted only from `refs/heads/main` and SHALL fail before any GCP call from any other ref; a `development` dispatch is accepted from any ref, which is how changes to the deploy workflow are testable from a branch before merge without touching production. The deploy job SHALL declare `permissions: contents: read, id-token: write` (required for OIDC; for `workflow_call`, the calling job SHALL grant the same, because a called workflow can only downgrade the caller's token permissions) and SHALL declare a job-level `concurrency` group named `deploy-api-${{ inputs.target }}` (the literal prefix `deploy-api-` plus the target, i.e. `deploy-api-production` or `deploy-api-development`) with `cancel-in-progress: false`. The group name SHALL NOT use `${{ github.workflow }}`, which resolves to the caller's name inside a called workflow. Automatic and manual deploys of the same target therefore share one group and queue instead of racing, while deploys of different targets never wait on each other; the concurrency group is declared only in the deploy workflow, not in the caller.

#### Scenario: api-only push deploys

- **GIVEN** a push to `develop`, or a push to `main` whose CI job passed, where every file changed since the commit currently deployed on that branch's target service matches the api-affecting path list (e.g. only `apps/api/**`)
- **WHEN** the deploy workflow runs
- **THEN** change detection decides to deploy and the image is built, pushed, and deployed to that target's service
- **AND** the Vercel build for the same push is skipped by `scripts/vercel-ignore.sh` (mirror behavior)

#### Scenario: web-only push does not deploy

- **GIVEN** a push to `develop` touching only `apps/web/**`
- **WHEN** the deploy workflow runs
- **THEN** change detection finds no api-affecting file between the deployed commit and the pushed commit and the image build, push, and deploy steps are skipped
- **AND** Vercel builds and deploys the web app

#### Scenario: manual dispatch for the first deploy

- **WHEN** the user triggers `workflow_dispatch` from the Actions tab (per the runbook) with a target
- **THEN** the workflow builds and deploys the dispatched ref's HEAD to that target's service regardless of changed paths, without consulting the deployed commit
- **AND** if the service does not exist yet, the deploy creates it

#### Scenario: Deploy workflow changes are testable from a branch

- **GIVEN** a branch that modifies `deploy-api.yml`
- **WHEN** the user dispatches the workflow from that branch with target `development`
- **THEN** the run uses the branch's version of the YAML and deploys `eco-metrics-api-dev`
- **AND** the production service is not touched

#### Scenario: Production dispatch from a non-main ref is rejected

- **GIVEN** a ref other than `main` (e.g. `develop` or `feature/x`)
- **WHEN** the user dispatches the workflow from it with target `production`
- **THEN** the workflow fails before authenticating to GCP with a message stating that production deploys only from `main`
- **AND** no image is built and no revision is created

#### Scenario: Overlapping deploys queue and never cancel a running deploy

- **GIVEN** a deploy running for commit A on a target and a newer commit B (or a manual dispatch) requesting a deploy to the same target
- **WHEN** B reaches the deploy job
- **THEN** B waits in that target's concurrency group (`deploy-api-production` or `deploy-api-development`) until A finishes
- **AND** A is not cancelled

#### Scenario: Deploys of different targets do not block each other

- **GIVEN** a production deploy running
- **WHEN** a development deploy starts
- **THEN** the development deploy runs without waiting for the production deploy

### Requirement: Automatic deploys are skipped when nothing api-affecting changed since the deployed commit

After the Google Cloud authentication step, a `workflow_call` run (not `workflow_dispatch`) SHALL decide whether to deploy. The workflow SHALL check out the full history (`fetch-depth: 0`), read the image tag (the commit SHA) currently serving on the **target's** Cloud Run service (`eco-metrics-api` or `eco-metrics-api-dev`), and run `git diff --name-only <deployed_sha> <github.sha>` against the api-affecting path list: `apps/api/**`, `packages/shared/**`, `Dockerfile`, `.dockerignore`, `.github/workflows/deploy-api.yml`, `package.json`, `package-lock.json`, `.npmrc`, `.nvmrc`, `nx.json`, `tsconfig.base.json`, `tsconfig.json`. If at least one changed file matches, the workflow SHALL build, push, and deploy; otherwise it SHALL skip those steps and finish successfully. The decision and its reason SHALL be logged (and written to the job summary, including the target and service). The detection SHALL fail safe: if the service or its image tag cannot be read (including when the service does not exist yet), if the tag is not a full commit SHA, or if the deployed SHA is not present in the checked-out history (e.g. after a force-push on `develop`), the workflow SHALL deploy. Because it diffs against the deployed commit and not only against the previous commit, an undeployed intermediate commit that changed the API still triggers a deploy on the next run. Each target diffs only against its own service, so a deploy of one target never causes the other to be skipped. `.github/workflows/ci.yml` is deliberately not part of the path list (it does not alter the image).

#### Scenario: Intermediate commit was cancelled

- **GIVEN** commit B (changes `apps/api/**`) whose deploy job was replaced by a newer one while it waited, then commit C (changes only `apps/web/**`) on `develop`, and the development service still serving commit A
- **WHEN** C's deploy job runs
- **THEN** `git diff A C` includes `apps/api/**` and the workflow deploys C

#### Scenario: Production diffs against its own serving commit

- **GIVEN** the production service serving commit P and the development service serving a newer commit D
- **WHEN** a merge commit M that contains D lands on `main` and its CI passes
- **THEN** production change detection runs `git diff P M` (not `git diff D M`)

#### Scenario: Deployed SHA not in history

- **GIVEN** the serving image tag is a SHA that is not an ancestor or otherwise present in the checked-out history
- **WHEN** change detection runs
- **THEN** the workflow logs that the deployed commit is unknown and deploys

#### Scenario: Deployed tag unreadable

- **GIVEN** the service does not exist yet, or its image tag is not a 40-character commit SHA, or the `gcloud` read fails
- **WHEN** change detection runs
- **THEN** the workflow logs the reason and deploys

#### Scenario: Decision is logged

- **WHEN** change detection finishes
- **THEN** the log and job summary state the target, the service, the deployed SHA, the target SHA, the matched files (or none), and the resulting decision (deploy or skip)

### Requirement: A user-executed runbook documents the entire GCP/GitHub/Vercel setup

`docs/deploy/cloud-run.md` SHALL exist as the single runbook the user follows after this change is pushed. It SHALL cover, in order: GCP project selection/creation and billing prerequisite (the always-free tier requires an active billing account); enabling the required APIs (Cloud Run, Artifact Registry, IAM, IAM Service Account Credentials, Security Token Service); `gcloud` CLI login; creating the `eco-metrics` Artifact Registry Docker repository; creating the `github-deployer` service account with `roles/run.admin` + `roles/artifactregistry.writer` (project-level) and `roles/iam.serviceAccountUser` on the Compute Engine default service account (the actAs requirement for Cloud Run deploys); creating the WIF pool and OIDC provider (issuer `https://token.actions.githubusercontent.com`, attribute mapping, and an attribute condition restricting to the repository `maf248/eco-metrics-earth`); granting `roles/iam.workloadIdentityUser` to the repository's principal set; extracting the provider full name; setting the five required GitHub variables plus the optional `CORS_ORIGIN_PATTERN` (an anchored Vercel preview regex, e.g. `^https://eco-metrics-earth-[a-z0-9-]+\.vercel\.app$` — unset by default; the workflow escapes commas and backslashes automatically, so the variable holds the raw value with no manual escaping); the ~5-minute IAM propagation note; triggering the first deploy (push to `develop`, or `workflow_dispatch`, which skips the gate and change detection); recording the `https://eco-metrics-api-<hash>.<region>.run.app` URL; the verification curls; setting `API_BASE_URL` in Vercel for Production AND Preview; the optional change-detection verification (a web-only push → the Deploy API job logs "skip" without building; an api-only push → the deploy job builds and deploys; a red CI on `main` → no deploy job runs); always-free limits (2M requests/month, 180,000 vCPU-seconds, 360,000 GiB-seconds — this project's volume is hundreds of requests) with a billing-alert recommendation and an Artifact Registry storage note (~0.5 GB free; images are ~100 MB compressed; occasional tag cleanup or a cleanup policy keeps storage trivial); and a troubleshooting section (WIF auth errors, image push denied, startup probe timeout with `gcloud run services logs read`, cold-start first request, an invalid `CORS_ORIGIN`/`CORS_ORIGIN_PATTERN` value failing Joi validation at boot → startup probe timeout with the validation error in the service logs, unsetting the `CORS_ORIGIN_PATTERN` GitHub variable not removing the already-deployed env var from the service — clear it with `gcloud run services update eco-metrics-api --remove-env-vars CORS_ORIGIN_PATTERN` — and the CI gate: the production deploy job skipped because CI failed or was cancelled, the deploy job skipping because change detection found no api-affecting change, forcing a deploy with `workflow_dispatch`, and `vars` not resolving in the called workflow).

#### Scenario: A developer can go from zero to a deployed API using only the runbook

- **GIVEN** a GCP account with billing enabled, the `gcloud` CLI, and admin access to the GitHub repo and Vercel project
- **WHEN** the user follows `docs/deploy/cloud-run.md` top to bottom
- **THEN** the API is deployed on Cloud Run, verified with the curls, and consumed by the deployed web app

#### Scenario: Troubleshooting covers the known failure modes

- **WHEN** a deploy fails or a CORS origin is rejected
- **THEN** the troubleshooting section has an entry matching the symptom (auth error / push denied / probe timeout / cold start / invalid CORS value at boot / stale pattern env var after unsetting the variable / deploy skipped by the gate or by change detection / variables unresolved in the called workflow) with the diagnostic command and fix

## REMOVED Requirements

### Requirement: Automatic API deploys are gated by the CI job on the same commit

**Reason**: It gated both deploys. Only production waits for CI now; the development deploy starts with the push.

**Migration**: Replaced by "Automatic API deploys run only as jobs of the CI workflow", "Production API deploys wait for the CI gate and the image build" and "Development API deploys start with the push".

### Requirement: Automatic API deploys also wait for the image build check

**Reason**: It applied to both deploys. The image build check still blocks production only.

**Migration**: Its scenarios move to "Production API deploys wait for the CI gate and the image build".
