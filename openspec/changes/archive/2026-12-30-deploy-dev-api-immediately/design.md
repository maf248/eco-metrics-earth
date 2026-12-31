## Context

`ci.yml` has two jobs that call the reusable `deploy-api.yml`, one per branch. Both declare `needs: [ci, api-image]`. Vercel builds the preview of `develop` right after the push, without waiting for anything.

Facts checked in the code and in past runs:

- The deploy job builds its own image. It does not reuse the one of `api-image`, so waiting for that job saves no time.
- `next build` does not read the API, and a failed read is never cached, so a preview that is ready a few seconds before the API recovers without a rebuild.
- The deploy concurrency group is `deploy-api-<target>` with `cancel-in-progress: false`: deploys of `develop` run one at a time and in order. A waiting deploy is replaced by a newer one.
- Change detection compares with the commit that is serving, so a deploy that failed or was replaced is recovered by the next push.
- `eco-metrics-api-dev` has its own image package and its own snapshot prefix. A bad development deploy cannot alter production data.

## Goals / Non-Goals

**Goals:** the development API is ready at about the same time as the preview; production keeps every gate.

**Non-Goals:** faster image builds, gated previews, changes to the deploy steps.

## Decisions

### 1. Remove `needs` from the development job

| Option                              | Gap between web and API | Cost                                                      |
| ----------------------------------- | ----------------------- | --------------------------------------------------------- |
| **A. Deploy at once (chosen)**      | about half a minute     | A commit with red tests can reach the development service |
| B. Wait only for `api-image`        | the time of that job    | Checks the same `Dockerfile` that the deploy builds again |
| C. Hold the preview until CI passes | none                    | Every preview takes as long as CI                         |
| D. Leave it as it is                | about 10 minutes        | None                                                      |

A was chosen by the user. It is one line, it matches how previews already work (no gate, fast feedback), and what B would check is checked by the deploy itself: an image that does not build is never pushed.

### 2. Keep the job inside `ci.yml`

A `push` trigger on `deploy-api.yml` would also start at once, but it would need its own branch filter and a second place that decides who deploys. Keeping both callers together leaves one file to read and the production check name untouched.

### 3. Pin the rule per branch in tests

The existing test only checks that production waits for `ci`. It will check that production needs exactly `ci` and `api-image`, that development declares no `needs`, and that each job keeps its branch condition and target. Loosening production by mistake then fails a unit test.

## Risks / Trade-offs

- **A commit with failing tests is served in development.** Accepted: it is a test environment and CI still reports the failure.
- **A broken API could be deployed.** An image that does not build is never pushed, and a revision that fails the startup probe gets no traffic. The last step of the job verifies the new revision.
- **The preview can still be ready a few seconds earlier.** Accepted and documented. The practice of adding the API contract first still applies.
- **The deploy job is red when the image does not build.** The run already fails today in that case, through `api-image`.

## Migration Plan

The first push to `develop` that carries the change uses it, because a push runs the workflow of its own commit. `deploy-api.yml` is in the list of API inputs, so editing its comment makes that push deploy the development API, which shows the new timing at once. For the same reason the next merge to `main` redeploys the production API once, with the same code and behind the usual gates. Rollback: restore the `needs` line.

## Open Questions

None.
