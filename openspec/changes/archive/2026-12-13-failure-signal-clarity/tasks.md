## Tasks

Applies on top of `provider-snapshot-warm-start`. No payload, shared type, design token or layout change.

- [x] 1. `common/errors/`: add `ProviderLoadTimeoutError(limitMs)` and `ProviderUnavailableError(snapshotKey, cause)`, both extending `ProviderError`, with unit tests for name, message, `cause` and `snapshotKey` (scenario: The 502 names the section).
- [x] 2. `ProviderSnapshotService`: throw `ProviderLoadTimeoutError` at the limit; defer the report of a timed-out load covered by a snapshot to its late rejection (late success `INFO`, late non-provider error warning); throw `ProviderUnavailableError(key, error)` when nothing can be served. Update the service tests and the category controller tests that assert the rethrown error (scenarios of "A snapshot served for a failed provider is reported", "A provider load has a total time limit", "Read failure falls back to the provider error", "Provider fails and nothing is stored").
- [x] 3. `ProviderFallbackReporter`: level `warning`; update its tests (scenario: A hidden failure is captured).
- [x] 4. `AllExceptionsFilter`: per-key group and fingerprint for `ProviderUnavailableError`, tag `snapshotKey`; keep the shared fingerprint for a keyless `ProviderError`. Tests for both and for two keys within 6 hours (scenarios: Provider failure is captured with a fixed fingerprint, A provider error without a key keeps the shared fingerprint, Sections without data do not hide each other).
- [x] 5. `OutboundHttpClient`: attempt, recovery and slow-request entries with `OUTBOUND_SLOW_REQUEST_MS = 3000`; tests with the stub transport and the captured log harness (the four scenarios of "Provider request attempts are logged"). Tests stay free of real delays.
- [x] 6. Web `bffFetch.ts`: export `BffStatusError`; `sectionFailureReporter.ts`: fingerprint, level and `cause` tag with a pure, exported `sectionFailureCause(error)`; tests for each cause and the throttle (scenarios of "A section without data is reported per section with its cause").
- [x] 7. Web `sentryConfig.ts`: add the aborted transition message to `ignoreErrors`; update its test (scenario: Noise lists are configured).
- [x] 8. Web `EChart.tsx`: resize only when not disposed and the entry's content box is non-zero; tests for both branches (scenarios: Resize, A hidden container is not resized).
- [x] 9. Docs: `docs/deploy/sentry.md` (signal table, levels, what emails, resolving old issues once), `AGENTS.md` (Error tracking bullets: levels, per-key fingerprint, attempt logs).
- [x] 10. Gates: `npm run lint`, `npm run typecheck`, `npm run build`, full `npm run test`, and the E2E specs touching provider states and charts (`--skipNxCache`).
