## 1. API

- [x] 1.1 `SENTRY_FLUSH_TIMEOUT_MS` in `common/sentry/sentry-flush.ts`, used by the filter and the reporter
- [x] 1.2 `ProviderFallbackReporter` with a per-key throttle, capture and bounded flush; unit tests
- [x] 1.3 `ProviderSnapshotService` reports every snapshot served for a failed provider; provided by `SnapshotsModule`; unit tests
- [x] 1.4 Level `error` for the `502` provider capture; unit test

## 2. Docs

- [x] 2.1 `docs/deploy/sentry.md`, `AGENTS.md` and `ROADMAP.md` (close the provider alerts item and renumber)

## 3. Close

- [x] 3.1 Gates: format, lint, typecheck, unit tests, build
- [x] 3.2 Archive the change
