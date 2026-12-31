## Why

A push to `develop` updates the web preview about 2.5 minutes later, but the development API waits for the whole CI run. The preview therefore talks to an old API for several minutes, and a page that needs a new endpoint looks broken until CI ends.

Measured on the push of commit `384461d`: the preview was ready after 2 min 24 s, the API deploy job started after 11 min and took 2 min 54 s, so the API was ready after about 14 min. The gap was more than 11 minutes. If the deploy starts with the push, both finish at about the same time.

## What Changes

- The `Deploy API (development)` job no longer waits for CI or for the image build check: it starts with the push to `develop`, in parallel with the verification jobs.
- **Production does not change**: `Deploy API (production)` still waits for the CI gate and the image build check, and the web on Vercel still waits for both.
- A commit with failing tests can reach the development API. A commit that does not build or does not start cannot: the previous revision keeps serving.
- The specs, runbooks and comments that say "both deploy only after CI passes" are corrected, and a test pins the new rule for each branch.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-cloud-run-deploy`: the CI gate and the image build check apply to production deploys only; development deploys start with the push.
- `ci-workflow`: only the production deploy depends on the CI gate job. The development deploy needs no other job, and a newer push still can never cancel it.
- `web-production-deploy-gate`: the accepted window in which a `develop` preview talks to an older API is one API deploy, not one CI run.

## Non-Goals

- No change to production: gates, names of the Vercel checks, change detection, image, service settings.
- No change to `deploy-api.yml` beyond its header comment.
- Not holding the `develop` previews until CI passes.
- No new deploy target, variable, secret or dependency.

## Impact

- CI: `.github/workflows/ci.yml` (one `needs` line and comments), `.github/workflows/deploy-api.yml` (comment).
- Tests: `apps/api/__tests__/scripts/deploy-api-check-name.test.ts`.
- Docs: `docs/deploy/cloud-run.md`, `docs/deploy/vercel.md`, `README.md`, `apps/api/README.md`, `AGENTS.md`, `ROADMAP.md` (CI/CD rows).
- Cost: deploys that a red or superseded run used to skip now run (about 3 minutes each). Standard runners are free on a public repository, and the registry cleanup policy keeps 3 development images.
