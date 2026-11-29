## MODIFIED Requirements

### Requirement: AllExceptionsFilter is the single Sentry capture point for 5xx

`AllExceptionsFilter` SHALL call `Sentry.captureException` exactly once for each response with status 500 or above, and never for a status below 500. Outside the filter only `ProviderFallbackReporter` SHALL capture, for a provider failure hidden by a snapshot. The API SHALL NOT register `SentryModule`, `SentryGlobalFilter` or `@SentryExceptionCaptured`. The existing Cloud Logging error entry and the response body SHALL be unchanged.

#### Scenario: Unexpected error is captured once

- **WHEN** the filter handles a plain `Error`
- **THEN** `captureException` is called once with that error, the logger writes its one `ERROR` entry and the response is the unchanged `500` body

#### Scenario: 4xx are never captured

- **WHEN** the filter handles `HttpException` with status 400, 401, 404 or 429
- **THEN** `captureException` is not called

#### Scenario: Provider failure is captured with a fixed fingerprint

- **WHEN** the filter handles a `ProviderError`
- **THEN** `captureException` is called once with fingerprint `['provider-unavailable']` and level `error`, and the response is the unchanged `502`

## ADDED Requirements

### Requirement: A provider failure hidden by a snapshot is reported to Sentry

`ProviderFallbackReporter` SHALL capture the provider error of a snapshot served in its place with fingerprint `['provider-fallback', <snapshot key>]`, level `error` (high priority, which sends the alert email), the key as the tag `snapshotKey` and the snapshot's `fetchedAt` as extra data. It SHALL admit a key at most once per 6 hours per instance, SHALL await a `Sentry.flush` bounded to 2000 ms only for an admitted report, and SHALL never throw.

#### Scenario: A hidden failure is captured

- **WHEN** a failure of the key `ocean-sea-level` is reported
- **THEN** `captureException` is called once with that error, fingerprint `['provider-fallback', 'ocean-sea-level']` and level `error`, and `flush` is awaited with 2000

#### Scenario: Repeats within the window are suppressed

- **GIVEN** a report of a key was admitted at time T
- **WHEN** the same key is reported at T + 10 minutes, then at T + 6 hours
- **THEN** the first is neither captured nor flushed and the second is captured

#### Scenario: Keys do not hide each other

- **WHEN** two different keys are reported within the window
- **THEN** both are captured

#### Scenario: A Sentry failure is ignored

- **GIVEN** `captureException` throws or `flush` rejects
- **WHEN** a failure is reported
- **THEN** the report resolves without an error
