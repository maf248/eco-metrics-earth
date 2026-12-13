## Why

Every API cold start fetches every provider again, because the provider caches live in memory. Cloud Run scales the API to zero, so this happens several times a day, and once a day as a burst: the web revalidates about 20 pages at once against a stopped API.

Evidence from Sentry and Cloud Logging (14 days up to 13 Dec 2026):

- A cold start takes 8 to 14 s until the startup probe passes (outliers 18 and 26 s). About 8 s of it is spent inside Node before Nest starts (process start at 05:38:22.06, "Starting Nest application" at 05:38:29.91 on 13 Dec); locally the same bundle starts in 0.65 s.
- After the boot, the burst runs every provider load in parallel on one throttled vCPU. Loads of 5 to 7 s are common, so the 7 s load limit fires and Sentry receives `Provider load timed out after 7000 ms` events (World Bank on 2, 12 and 13 Dec, WGMS on 6 Dec, five sections at once on the dev service on 7 Dec), although a stored snapshot of the same data was in the bucket all along.
- On 3 Dec Cloud Run aborted three requests of the burst ("The request was aborted after waiting too long for an available instance"), which the web reported as section read failures. No out-of-memory event exists in the last 30 days.
- Every burst logs `MaxListenersExceededWarning: 11 error listeners added to [PassThrough]` once. It does not reproduce locally (concurrent authenticated GCS reads, stats and writes, with and without Sentry), and Node prints no stack for it.

## Goals

1. On the first request of a key in a process, serve the stored snapshot right away when it is recent, and refresh the provider in the background. A cold start then answers from the bucket instead of waiting for every provider.
2. Keep the bucket inside the GCS Always Free tier and add no cost.
3. Make the next `MaxListenersExceededWarning` (and any other process warning) carry its stack in Cloud Logging, so its origin can be fixed instead of guessed.
4. Log how long the process took to become ready, so boot time can be measured in Cloud Run before any boot-time optimisation is chosen.

## Non-Goals

- No change to the 7 s load limit, the outbound per-attempt timeout or the retry policy: without per-provider latency data from Cloud Run, lowering them risks aborting providers that are slow but healthy.
- No boot-time optimisation (startup CPU boost, bundling dependencies, compile cache, execution environment): they cannot be validated locally and some have a cost. They are recorded in `ROADMAP.md` to be evaluated with the boot log of goal 4.
- No change to Sentry levels or fingerprints (handled by its own change), to the web, or to the write policy of the bucket.
- No `min-instances` or memory change (both cost money).

## Impact

- API only: `apps/api/src/common/snapshots/provider-snapshot.service.ts`, `apps/api/src/main.ts`, the `Dockerfile` `CMD`, and their tests.
- Docs: `AGENTS.md` (Provider snapshots paragraph), `docs/deploy/cloud-run.md` (snapshot section: read counts), `ROADMAP.md` (boot-time item).
- Capabilities: `provider-snapshot-fallback` (cold start behaviour), `api-structured-logging` (boot log and process warnings).
- Cost: none. The cold start read adds one Class B operation per key and process (20 keys, about 7 cold starts a day: about 4,200 a month, 8,400 with the existing `stat`), far below the 50,000 free Class B operations. Same-region egress is free.
