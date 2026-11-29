## Why

When a provider fails and a snapshot exists, the API serves the snapshot with `200` and only logs a warning, so nobody is told: the outage is first noticed on the page, and after 30 days the section becomes unavailable. It is the usual case, and it hides malformed provider data as well as outages.

The other case, a `502` without a snapshot, is captured with level `warning`. Sentry gives warnings medium priority, and the alert rule that emails the owner only fires for high priority issues, so a new outage sends no email either.

## What Changes

- A snapshot served because its provider failed is reported to Sentry, as one issue per snapshot key, at most once per key every 6 hours per instance.
- Both provider reports (the stale fallback and the `502`) use level `error`, so a new issue is high priority and sends the email.
- The response, its status and the Cloud Logging warning do not change.

A scheduled GitHub Actions check of `GET /api/v1/health/dependencies` was considered and dropped: it adds a workflow, needs access to the API, and only sees whether a provider answers, not whether its data is usable.

## Impact

- API: `common/sentry/provider-fallback-reporter.ts` (new), `common/sentry/sentry-flush.ts` (new), `ProviderSnapshotService`, `SnapshotsModule`, `AllExceptionsFilter`, unit tests.
- Docs: `docs/deploy/sentry.md`, `AGENTS.md`, `ROADMAP.md`.
- Specs: `api-error-tracking`, `provider-snapshot-fallback`, `error-tracking-runbook`.
- No new environment variable, dependency, endpoint or contract change.
