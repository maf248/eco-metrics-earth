## Tasks

API only. No payload, shared type or web change.

- [x] 1. `provider-snapshot.service.ts`: in `refresh`, report to `ProviderFallbackReporter` only a `ProviderError` that is not an `OutboundTimeoutError`; keep the warning log for every failure. Update the comments that describe the refresh. Scenarios: A failed refresh is reported, A timed-out refresh is only logged.
- [x] 2. `apps/api/__tests__/common/snapshots/provider-snapshot.service.test.ts`: add one test for an `OutboundTimeoutError` refresh (warning logged, reporter not called, no unhandled rejection) and one for the next request after it (usual path, reported once), one each for an `OutboundNetworkError` and an `OutboundHttpStatusError` refresh (still reported), and keep the existing `ProviderError` and programming error cases green. Scenarios: A timed-out refresh is only logged, A timed-out refresh leaves the next request on the usual path.
- [x] 3. Docs: `AGENTS.md` (Error tracking: the reporter is not called for a timed-out background refresh), `docs/deploy/sentry.md` (when `provider-fallback` is reported).
- [x] 4. Gates: `npm run lint`, `npm run typecheck`, `npm run build`, full `npm run test`. No E2E: the E2E fixture server never times out and the web is unchanged.
