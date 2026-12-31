## 1. Workflow

- [x] 1.1 In `.github/workflows/ci.yml`, remove `needs` from `deploy-api-development` and leave its condition, permissions and target unchanged; `deploy-api-production` is not edited
- [x] 1.2 Correct the comments that say both deploys wait for CI: above the deploy jobs, above `ci` (only the production deploy depends on it), above `api-image` (a skipped job would skip only the production deploy) and in the header of `.github/workflows/deploy-api.yml`; keep the Vercel contract comments

## 2. Tests

- [x] 2.1 In `apps/api/__tests__/scripts/deploy-api-check-name.test.ts`, check that production needs exactly `ci` and `api-image`, that development declares no `needs`, and that each job keeps its branch condition, target and permissions
- [x] 2.2 Confirm that the new tests fail when `needs` is put back on development and when it is removed from production, then restore the file
- [x] 2.3 Run the affected API and web script tests and the typecheck

## 3. Documentation

- [x] 3.1 `docs/deploy/cloud-run.md`: introduction, deploy triggers, change-detection checks and the "job was skipped" entry, separating `develop` from `main`
- [x] 3.2 `docs/deploy/vercel.md`: how the API is gated and the window of the `develop` previews
- [x] 3.3 `README.md`, `apps/api/README.md`, `AGENTS.md` and the CI/CD rows of `ROADMAP.md`; the rule in `AGENTS.md` becomes "never add a production deploy trigger that bypasses CI"
- [x] 3.4 Search the tracked files for remaining statements that the development deploy waits for CI

## 4. Close

- [x] 4.1 Run the gates: format, lint, typecheck, build and unit tests with coverage; no E2E, because no application code changes
- [x] 4.2 Reviewer audit, then archive the change

After the push (not part of this checklist): check on the first run that the development deploy starts with the push (it deploys, because `deploy-api.yml` is an API input), and on the next merge to `main` that production still waits
