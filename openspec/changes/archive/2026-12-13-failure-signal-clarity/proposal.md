## Why

Sentry and the logs do not say clearly what failed and whether a visitor lost data:

- A provider failure hidden by a snapshot (the page had data) is reported at level `error`, the same as a page without data, so it sends the alert email. A load that only passed the 7 s limit is reported even when it finishes well a moment later.
- A provider failure without a snapshot (a `502`: the section had no data) is one global issue, `provider-unavailable`, for every section and provider, throttled as one group: a second section without data within 6 hours is never reported.
- A section of the web left without data because the API did not answer (cold start, abort, `500`) is grouped by stack trace and message, without a tag that says why (timeout, unreachable API, status, unusable payload).
- Each provider request attempt that fails and is retried leaves no trace at all. There is no latency data per provider, which is what any future timeout tuning needs.
- Two web issues are not real failures: a View Transition aborted because the tab was hidden (WEB-3, browser noise), and a chart resized while its container was hidden during a client navigation, which made ECharts throw `Cannot read properties of null (reading '0')` (WEB-5). ECharts already ignores a `resize()` on a disposed instance, so the crash happens on a live chart whose container measures 0 × 0.

## Goals

1. Three clear signals, by impact:
   - **Data missing** (a visitor saw a section without data): Sentry level `error`, which sends the email. API `502` without a snapshot as `provider-unavailable` per snapshot key; web section without data as `section-data-missing` per section, tagged with the cause.
   - **Provider failed, data served** (a snapshot covered it): Sentry level `warning`, no email, per snapshot key, only when the provider load really failed.
   - **Request detail**: every failed, retried, recovered or slow provider request attempt as a structured Cloud Logging entry, never in Sentry.
2. Stop the two noise issues: filter the aborted View Transition, and never resize a chart whose container has no size.
3. Stay inside the free tiers: Sentry events go down, logs grow by a few KB a day.

## Non-Goals

- No change to timeouts, retries, the 7 s load limit or the snapshot write policy.
- No change to Sentry alert rules in the UI (the `warning` level already sends no email under the current rules), to sampling, tracing or logs product.
- No web report for a provider `502`: the API already reports it per key, and a second event per section would double count.
- No change to the throttle windows (6 h for provider groups, 5 min for others).

## Impact

- API: `common/http/outbound-http-client.service.ts` (attempt logs), `common/errors/` (`ProviderUnavailableError`, `ProviderLoadTimeoutError`), `common/snapshots/provider-snapshot.service.ts` (late outcome, key on the `502`), `common/sentry/provider-fallback-reporter.ts` (level), `common/filters/all-exceptions.filter.ts` (fingerprint and group per key).
- Web: `lib/bffFetch.ts` (typed status error), `lib/sectionFailureReporter.ts` (fingerprint, cause tag), `lib/sentryConfig.ts` (noise), `components/charts/EChart.tsx` (resize guard).
- Docs: `docs/deploy/sentry.md` (signal table, levels), `AGENTS.md` (Error tracking).
- Capabilities: `api-error-tracking`, `provider-snapshot-fallback`, `api-data-layer`, `web-error-tracking`, `chart-foundation`.
- Depends on `provider-snapshot-warm-start` (archived first): its refresh reports through the same reporter, so it inherits the `warning` level.
