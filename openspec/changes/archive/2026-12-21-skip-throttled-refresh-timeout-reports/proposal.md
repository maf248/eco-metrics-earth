## Why

Almost every open issue of the API in Sentry is a `provider-fallback` warning with an `OutboundTimeoutError`, raised by the background refresh of a cold start. None of them is a provider outage.

Evidence from Sentry and Cloud Logging (week up to 21 Dec 2026):

- About 20 issues (OWID, NOAA LSA, NSIDC, GBIF, World Bank, WGMS, FAOSTAT, Copernicus Climate Pulse) open in the same second, twice a day: during the daily revalidation burst (around 05:45 UTC) and at any other cold start (12:50 UTC on 21 Dec).
- On 21 Dec at 12:50 a new instance answered every category in under 1 s from its warm-started snapshots, then started one refresh per key. About 40 outbound requests to 10 unrelated hosts all failed their first attempt as timeouts after 12.8 to 19.4 s, against a 10 s per-attempt timeout. The timers fired late: Cloud Run throttles the CPU once no request is in flight, so the process barely ran until the next request arrived.
- The design of the warm start already expected this ("Its timeouts may then fire, which only logs a warning; the next request runs `load()` again"), but its requirement reports every `ProviderError` of the refresh, timeouts included.

The noise hides real outages among warnings that need no action, and the issues reopen at every cold start.

## Goals

1. A background refresh that fails with an outbound timeout is logged as a warning and not reported to Sentry.
2. Real outages keep being reported: a refresh failure for any other `ProviderError` (status, network, unusable data) is still reported, and a timeout is reported by the usual path of the key's next request, which runs with CPU.
3. No cost: no new request, store operation, instance or Cloud Run setting.

## Non-Goals

- No change to the warm start itself, the 7 s load limit, the per-attempt timeout, the retry policy or the write policy.
- No change to the report of a load that passes the 7 s limit and fails afterwards.
- No Cloud Run CPU setting (`--no-cpu-throttling`, `--cpu-boost`, `min-instances`): they cost money or need billing data first.
- No change to the web.

## Impact

- API only: `apps/api/src/common/snapshots/provider-snapshot.service.ts` and its test.
- Docs: `AGENTS.md` (Error tracking), `docs/deploy/sentry.md` (when `provider-fallback` is reported).
- Capability: `provider-snapshot-fallback` (cold start refresh).
- Cost: none. Fewer Sentry events, the same outbound requests and store operations.
