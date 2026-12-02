## Approach

Rules and command-line flags only, so CI and the runner configuration stay as they are and the change reverts with the text.

- Commands go through `npx nx e2e web -- <flags>`: without the `--`, Nx takes `--project` as its own option and Playwright runs all five projects.
- `--skipNxCache` when the change touches the API: the cached `e2e` target does not have `apps/api` in its inputs.
- The heavy-run check matches `.bin/jest`, `.bin/playwright test`, `.bin/next build` and the title `next build` gives itself (`next-build`), so it matches neither `next dev`'s own jest-worker processes nor the shell that runs the check.

## Alternatives considered

- **GPU rendering:** software rendering was about 14% of total CPU in a 30 s sample of a local run; the rest cannot move to a GPU, and it would differ from CI.
- **Disabling coverage in `jest.config.cjs`:** CI would stop enforcing the thresholds.
- **E2E on `next start`:** adds a build to every run.
- **More workers by default:** machines differ and the suite runs on slower and faster ones; a developer measures and sets `E2E_WORKERS` per machine.

## Risks

- An agent can pick too few specs: an unclear scope runs the full suite, and CI must be green before merging.
- Without traces an intermittent failure leaves none: repeat with `--trace=on`.
- One heavy run at a time is a written rule, not enforced by a lock.
