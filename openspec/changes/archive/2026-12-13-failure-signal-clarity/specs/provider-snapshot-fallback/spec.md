## MODIFIED Requirements

### Requirement: The stored snapshot is read at a key's warm start and when the provider fails

The first `resolve` of a key in a process SHALL read the store once (its warm start), shared by concurrent first calls and never repeated in that process, and SHALL keep a found snapshot in memory. On a `ProviderError` from `load()`, `resolve` SHALL serve the in-memory last good value, else read the store (unless an empty read in the last hour or a failed read in the last minute), serve a found snapshot with `stale: true` and its `fetchedAt` with a warning, and otherwise throw a `ProviderUnavailableError` that names the key, with the error as its `cause`. Other errors SHALL be rethrown without a read. The stale path SHALL apply no age threshold.

#### Scenario: Provider fails and a snapshot exists

- **GIVEN** `load` throws a `ProviderError` and the store holds a snapshot with `fetchedAt` 10 days ago
- **WHEN** `resolve` runs
- **THEN** it returns the stored payload with `stale: true` and `fetchedAt` 10 days ago, and exactly one `read` happened

#### Scenario: Provider fails and nothing is stored

- **GIVEN** `load` throws a `ProviderError` and the store has no snapshot
- **WHEN** `resolve` runs
- **THEN** a `ProviderUnavailableError` with that key and the original error as `cause` is thrown, and exactly one `read` happened

#### Scenario: Second failure does not read again

- **GIVEN** a stale result was served from a stored snapshot
- **WHEN** `load` fails again in the same process
- **THEN** the in-memory snapshot is served and `read` is not called again

#### Scenario: A healthy key reads once per process

- **GIVEN** `load` succeeds and the store holds nothing
- **WHEN** `resolve` runs three times for the same key
- **THEN** `read` was called exactly once

#### Scenario: Concurrent first calls share the read

- **GIVEN** a store whose `read` takes a while
- **WHEN** two `resolve` calls of the same key start together
- **THEN** `read` was called exactly once and both calls get the same result

#### Scenario: Programming errors are not masked

- **GIVEN** `load` throws a plain `Error` and the store holds a snapshot older than the warm start window
- **WHEN** `resolve` runs
- **THEN** the plain `Error` is rethrown

#### Scenario: An empty read is remembered

- **GIVEN** `load` throws a `ProviderError` repeatedly and the store holds no snapshot
- **WHEN** `resolve` runs five times within an hour
- **THEN** `read` was called once, and it is called again after the hour passes

#### Scenario: A failed read is retried sooner

- **GIVEN** `load` throws a `ProviderError` and `read` rejects
- **WHEN** `resolve` runs again within a minute, and again after a minute
- **THEN** `read` is not called in the first case and is called once more in the second

### Requirement: Storage failures never break a response or liveness

Every `SnapshotStore` call made by `ProviderSnapshotService` SHALL be guarded by a timeout and a catch that logs a warning (key, operation, error name and message, never the payload) and treats the call as "nothing stored" or "write skipped". A storage failure SHALL NOT change the outcome of a successful `load()`. The GCS client SHALL be created lazily on first use and SHALL NOT be touched at application boot or by `GET /api/v1/health`.

#### Scenario: Write failure is swallowed

- **GIVEN** a store whose `write` rejects and a successful `load`
- **WHEN** `resolve` runs
- **THEN** it returns the fresh result with `stale: false` and a warning is logged

#### Scenario: Stat failure is swallowed

- **GIVEN** a store whose `stat` rejects and a successful `load`
- **WHEN** `resolve` runs
- **THEN** the fresh result is returned and the write is attempted as if nothing were stored

#### Scenario: Read failure falls back to the provider error

- **GIVEN** `load` throws a `ProviderError` and `read` rejects
- **WHEN** `resolve` runs
- **THEN** a `ProviderUnavailableError` whose `cause` is the original `ProviderError` is thrown and a warning is logged

#### Scenario: Slow storage is cut off

- **GIVEN** a store call that never settles
- **WHEN** `resolve` runs
- **THEN** it continues after the timeout and returns the provider result

#### Scenario: Liveness is independent of storage

- **GIVEN** a store whose every method rejects
- **WHEN** `GET /api/v1/health` is called
- **THEN** the response is `200` with `{ "status": "ok" }` and no store method was called

### Requirement: A snapshot served for a failed provider is reported

When `resolve` serves a snapshot because `load()` threw a `ProviderError` within the time limit, it SHALL report the key, the error and the snapshot's `fetchedAt` to `ProviderFallbackReporter` before returning, and SHALL keep logging its warning. When it serves a snapshot because the time limit passed, it SHALL report only if the pending load later rejects with a `ProviderError` (that error, with the snapshot's `fetchedAt`); a later success SHALL only be logged as `INFO` and a later non-provider error as a warning. It SHALL NOT report a successful load, an error it throws, or an error that is not a `ProviderError`.

#### Scenario: Stale result is reported

- **GIVEN** `load` throws a `ProviderError` and the store holds a snapshot
- **WHEN** `resolve` runs
- **THEN** the reporter receives the key, that error and the stored `fetchedAt` once, and the stale result is returned

#### Scenario: Nothing stored is not reported here

- **GIVEN** `load` throws a `ProviderError` and the store has no snapshot
- **WHEN** `resolve` runs
- **THEN** a `ProviderUnavailableError` is thrown and the reporter is not called, because the exception filter captures it

#### Scenario: Success and programming errors are not reported

- **WHEN** `load` succeeds, or throws a plain `Error`
- **THEN** the reporter is not called

#### Scenario: A slow load that finishes is not reported

- **GIVEN** the time limit passed, a snapshot was served, and the pending load then resolves
- **WHEN** it settles
- **THEN** the reporter is not called and an `INFO` entry says the load finished after the limit

#### Scenario: A slow load that fails is reported when it fails

- **GIVEN** the time limit passed, a snapshot was served, and the pending load then rejects with a `ProviderError`
- **WHEN** it settles
- **THEN** the reporter receives the key, that error and the snapshot's `fetchedAt` once

### Requirement: A provider load has a total time limit

`resolve` SHALL wait at most 7 seconds for `load()`, whatever number of requests and retries it makes, and SHALL then treat it as failed with a `ProviderLoadTimeoutError` (a `ProviderError` whose message names the limit), so that a snapshot normally reaches the web before its 10 second read timeout (a bucket that is slow at the same time can exceed it). It SHALL NOT change the outcome of a load that ends within the limit, and a load that ends after it SHALL NOT cause an unhandled rejection.

#### Scenario: Hung provider with a snapshot

- **GIVEN** `load` never settles and the store holds a snapshot
- **WHEN** 7 seconds pass
- **THEN** the snapshot is returned with `stale: true` and nothing is reported yet

#### Scenario: Hung provider without a snapshot

- **GIVEN** `load` never settles and nothing is stored
- **WHEN** 7 seconds pass
- **THEN** a `ProviderUnavailableError` is thrown whose `cause` is a `ProviderLoadTimeoutError` that names the limit

#### Scenario: Slow load within the limit

- **GIVEN** `load` resolves just before 7 seconds
- **WHEN** `resolve` runs
- **THEN** the fresh payload is returned with `stale: false`

#### Scenario: Load fails after the limit

- **GIVEN** a snapshot was served because the limit passed
- **WHEN** `load` rejects later
- **THEN** the rejection is handled, and it is reported only when it is a `ProviderError`

## ADDED Requirements

### Requirement: A failure with nothing to serve names its snapshot key

When `resolve` has no snapshot to serve for a `ProviderError`, it SHALL throw a `ProviderUnavailableError` (a `ProviderError`) whose `snapshotKey` is the key, whose `cause` is the original error and whose message is `No data to serve for "<key>": <cause name>: <cause message>`. The endpoint answer SHALL stay the constant `502` body.

#### Scenario: The 502 names the section

- **GIVEN** the provider of `ocean-health-sea-level` fails and nothing is stored
- **WHEN** `GET /api/v1/ocean-health/sea-level` is called
- **THEN** the response is the constant `502` body, and the error handled by the filter is a `ProviderUnavailableError` with `snapshotKey` `ocean-health-sea-level`
