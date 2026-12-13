## MODIFIED Requirements

### Requirement: AllExceptionsFilter is the single Sentry capture point for 5xx

`AllExceptionsFilter` SHALL call `Sentry.captureException` exactly once for each response with status 500 or above, and never for a status below 500. Outside the filter only `ProviderFallbackReporter` SHALL capture, for a provider failure hidden by a snapshot. A `ProviderUnavailableError` SHALL be captured with fingerprint `['provider-unavailable', <snapshot key>]` and the tag `snapshotKey`; any other `ProviderError` with `['provider-unavailable']`. The API SHALL NOT register `SentryModule`, `SentryGlobalFilter` or `@SentryExceptionCaptured`. The existing Cloud Logging error entry and the response body SHALL be unchanged.

#### Scenario: Unexpected error is captured once

- **WHEN** the filter handles a plain `Error`
- **THEN** `captureException` is called once with that error, the logger writes its one `ERROR` entry and the response is the unchanged `500` body

#### Scenario: 4xx are never captured

- **WHEN** the filter handles `HttpException` with status 400, 401, 404 or 429
- **THEN** `captureException` is not called

#### Scenario: Provider failure is captured with a fixed fingerprint

- **WHEN** the filter handles a `ProviderUnavailableError` for the key `ocean-health-sea-level`
- **THEN** `captureException` is called once with fingerprint `['provider-unavailable', 'ocean-health-sea-level']`, level `error` and the tag `snapshotKey`, and the response is the unchanged `502`

#### Scenario: A provider error without a key keeps the shared fingerprint

- **WHEN** the filter handles a plain `ProviderError`
- **THEN** `captureException` is called once with fingerprint `['provider-unavailable']` and level `error`

### Requirement: Captures are throttled per event group to protect the monthly quota

A throttle SHALL key each 5xx by its event group: `provider-unavailable:<snapshot key>` for a `ProviderUnavailableError`, `provider-unavailable` for any other `ProviderError`, else `name: message`. It SHALL admit a group at most once per 6 hours for the provider groups and once per 5 minutes for any other group. A suppressed capture SHALL still log and respond as before. The throttle SHALL take an injectable clock and keep its state in memory.

#### Scenario: Repeated provider outage is collapsed

- **GIVEN** a `provider-unavailable` capture was admitted at time T
- **WHEN** another `ProviderError` is handled at T + 10 minutes, then at T + 6 hours
- **THEN** the first is suppressed and the second is admitted

#### Scenario: Distinct unexpected errors pass, duplicates do not

- **WHEN** two errors with different messages and then the first one again within 5 minutes are handled
- **THEN** the first two are admitted and the repeat is suppressed

#### Scenario: A repeat after the window is admitted

- **WHEN** the same unexpected error is handled at T and again at T + 5 minutes
- **THEN** both are admitted

#### Scenario: Sections without data do not hide each other

- **WHEN** `ProviderUnavailableError`s for two different keys are handled within 6 hours
- **THEN** both are admitted

### Requirement: A provider failure hidden by a snapshot is reported to Sentry

`ProviderFallbackReporter` SHALL capture the provider error of a snapshot served in its place with fingerprint `['provider-fallback', <snapshot key>]`, level `warning` (medium priority: visible in Sentry, no alert email, because the visitor still got data), the key as the tag `snapshotKey` and the snapshot's `fetchedAt` as extra data. It SHALL admit a key at most once per 6 hours per instance, SHALL await a `Sentry.flush` bounded to 2000 ms only for an admitted report, and SHALL never throw.

#### Scenario: A hidden failure is captured

- **WHEN** a failure of the key `ocean-sea-level` is reported
- **THEN** `captureException` is called once with that error, fingerprint `['provider-fallback', 'ocean-sea-level']` and level `warning`, and `flush` is awaited with 2000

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
