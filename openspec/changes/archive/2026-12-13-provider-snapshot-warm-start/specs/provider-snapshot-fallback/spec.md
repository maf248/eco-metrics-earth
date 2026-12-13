## REMOVED Requirements

### Requirement: The snapshot is read lazily and only when the provider fails

**Reason**: A cold start now reads the stored snapshot of a key once, before the provider is asked, so the snapshot is no longer read only when the provider fails. Replaced by "The stored snapshot is read at a key's warm start and when the provider fails" and "A recent snapshot is served at a cold start and refreshed in the background".

**Migration**: None for clients. Tests that asserted that a healthy cold start never reads the store now expect one read per key and process.

## MODIFIED Requirements

### Requirement: The snapshot is written only when content changed or the stored one is old

After a successful `load()`, `resolve` SHALL compute a SHA-256 content hash of the payload and persist it per this policy, so the store receives at most about one write per key per day regardless of cold starts. On the first success of a key in a process it SHALL call `stat(key)` and write when nothing is stored, the stored hash differs, or the stored `fetchedAt` is 24 hours old or more; otherwise it SHALL write nothing. On later successes in the same process it SHALL write when the hash differs from the last persisted one or the last persisted time is 24 hours old or more. `stat` SHALL be attempted at most once per key per process, whatever its outcome; when it fails or times out the write proceeds as if nothing were stored. After a failed or timed-out write the key SHALL NOT be written again for 1 hour, including when the content changed in the meantime; the first success after that window SHALL try again. The whole persistence step SHALL be awaited within a single 5 second timeout, however many store calls the policy makes. Apart from the one read of a key's warm start, `resolve` SHALL NOT download a payload on a successful path.

#### Scenario: Nothing stored yet

- **GIVEN** `stat` returns `undefined`
- **WHEN** a first successful `resolve` runs
- **THEN** exactly one `stat` and one `write` happen, and `write` receives the payload, the hash and `fetchedAt`

#### Scenario: Unchanged and fresh snapshot is not rewritten

- **GIVEN** `stat` returns the same hash and a `fetchedAt` 2 hours ago
- **WHEN** a successful `resolve` runs
- **THEN** no `write` happens

#### Scenario: Changed content is written

- **GIVEN** `stat` returns a different hash and a `fetchedAt` 2 hours ago
- **WHEN** a successful `resolve` runs
- **THEN** one `write` happens

#### Scenario: Old snapshot is refreshed even if unchanged

- **GIVEN** `stat` returns the same hash and a `fetchedAt` 25 hours ago
- **WHEN** a successful `resolve` runs
- **THEN** one `write` happens

#### Scenario: Repeated successes in one process cost nothing

- **GIVEN** a first success persisted (or skipped) the snapshot
- **WHEN** `resolve` succeeds again with identical content within 24 hours
- **THEN** neither `stat` nor `write` is called again

#### Scenario: A later change in the same process is written

- **GIVEN** a persisted snapshot and a later success with different content
- **WHEN** `resolve` runs
- **THEN** one `write` happens without a new `stat`

#### Scenario: Time threshold applies in the same process

- **GIVEN** a snapshot persisted 25 hours ago in this process and a success with identical content
- **WHEN** `resolve` runs
- **THEN** one `write` happens

#### Scenario: A failing write backs off for one hour

- **GIVEN** a store whose `write` rejects
- **WHEN** `resolve` succeeds five times in a row within the hour, even with changing content
- **THEN** exactly one `write` was attempted, and after the hour passes the next success attempts one more

#### Scenario: Stat is attempted once per process

- **GIVEN** a store whose `stat` rejects or never settles
- **WHEN** `resolve` succeeds several times for the same key
- **THEN** `stat` was called exactly once

#### Scenario: A hung store bounds the persist step

- **GIVEN** a store whose `stat` and `write` never settle
- **WHEN** `resolve` succeeds
- **THEN** it returns the fresh result after a single 5 second timeout, not one timeout per store call

### Requirement: The three OWID categories serve a stale snapshot when OWID fails

`co2-emissions`, `global-temperature` and `energy-sources` SHALL assemble their payload through `ProviderSnapshotService.resolve` keyed by the category slug. When it returns `stale: true` the endpoint SHALL respond `200` with the stored payload, `meta.stale: true` and `meta.fetchedAt` equal to the stored fetch time. When it returns `stale: false` the endpoint SHALL respond with `meta.stale: false` and `meta.fetchedAt` equal to the fetch time. `buildOwidEnvelope` SHALL take `fetchedAt` and `stale` and rebuild `meta.source` from the current publisher definition plus the payload's `lastUpdated`. `recordProviderUpdate` SHALL only be called for fresh results. With the disabled store the endpoints SHALL behave as before except for the added `meta.stale: false`.

#### Scenario: Provider down with a snapshot

- **GIVEN** the transport stub failing every request and a stub store holding a snapshot fetched 10 days ago (older than the warm start window)
- **WHEN** `GET /api/v1/energy-sources` is called
- **THEN** the response is `200`, `success: true`, `meta.stale: true`, `meta.fetchedAt` is that snapshot's time and `data` equals the stored payload

#### Scenario: Provider down without a snapshot

- **GIVEN** the transport stub failing every request and an empty store
- **WHEN** each of the three endpoints is called
- **THEN** each responds `502` with the constant provider-error body

#### Scenario: Provider up

- **GIVEN** the transport stub serving the fixtures
- **WHEN** each endpoint is called
- **THEN** the response is `200` with `meta.stale: false` and `meta.fetchedAt` equal to the response time

#### Scenario: Persistence disabled

- **GIVEN** the disabled store and the provider down
- **WHEN** an endpoint is called
- **THEN** the response is `502`, as before this change

#### Scenario: Storage error does not break a good response

- **GIVEN** a store whose methods reject and the provider up
- **WHEN** an endpoint is called
- **THEN** the response is `200` with fresh data

#### Scenario: Provider catalog is untouched by stale responses

- **GIVEN** a stale response was served
- **WHEN** the data-sources catalog is read
- **THEN** its OWID `lastUpdated` was not advanced by the stale payload

## ADDED Requirements

### Requirement: The stored snapshot is read at a key's warm start and when the provider fails

The first `resolve` of a key in a process SHALL read the store once (its warm start), shared by concurrent first calls and never repeated in that process, and SHALL keep a found snapshot in memory. On a `ProviderError` from `load()`, `resolve` SHALL serve the in-memory last good value, else read the store (unless an empty read in the last hour or a failed read in the last minute), serve a found snapshot with `stale: true` and its `fetchedAt` with a warning, and otherwise rethrow the error. Other errors SHALL be rethrown without a read. The stale path SHALL apply no age threshold.

#### Scenario: Provider fails and a snapshot exists

- **GIVEN** `load` throws a `ProviderError` and the store holds a snapshot with `fetchedAt` 10 days ago
- **WHEN** `resolve` runs
- **THEN** it returns the stored payload with `stale: true` and `fetchedAt` 10 days ago, and exactly one `read` happened

#### Scenario: Provider fails and nothing is stored

- **GIVEN** `load` throws a `ProviderError` and the store has no snapshot
- **WHEN** `resolve` runs
- **THEN** the original `ProviderError` is rethrown and exactly one `read` happened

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

### Requirement: A recent snapshot is served at a cold start

When a key's warm start finds a snapshot at most 7 days old (`SNAPSHOT_WARM_START_MAX_AGE_MS`, the web's silent window for stale data), `resolve` SHALL return it with `stale: false` and the stored `fetchedAt` without waiting for `load()`, and SHALL start one background refresh. A `fetchedAt` in the future SHALL count as age 0 and an unparseable one as not recent. An older snapshot, no snapshot or a failed read SHALL leave `resolve` on its usual path. The stale scenarios of the category requirements apply after a key's warm start, or to snapshots older than the window.

#### Scenario: Recent snapshot at a cold start

- **GIVEN** the store holds a snapshot of the key fetched 2 days ago and `load` never settles
- **WHEN** the first `resolve` of the key runs
- **THEN** it returns the stored payload with `stale: false` and the stored `fetchedAt` without waiting for `load`, and `load` was called once

#### Scenario: An old snapshot is not served fresh

- **GIVEN** the store holds a snapshot fetched 8 days ago and `load` succeeds
- **WHEN** the first `resolve` of the key runs
- **THEN** it waits for `load` and returns its payload with `stale: false` and `fetchedAt` now

#### Scenario: An old snapshot still covers a failure without a second read

- **GIVEN** the store holds a snapshot fetched 8 days ago and `load` throws a `ProviderError`
- **WHEN** the first `resolve` of the key runs
- **THEN** the snapshot is returned with `stale: true` and `read` was called exactly once

#### Scenario: A failed read falls back to the provider

- **GIVEN** a store whose `read` rejects and `load` succeeds
- **WHEN** the first `resolve` of the key runs
- **THEN** the fresh payload is returned

#### Scenario: A future fetchedAt counts as recent

- **GIVEN** the store holds a snapshot whose `fetchedAt` is one hour in the future
- **WHEN** the first `resolve` of the key runs
- **THEN** the snapshot is returned with `stale: false` and a refresh starts

### Requirement: A cold start refresh replaces the served snapshot or reports its failure

While a key's background refresh runs and its last good value is within the warm start window, `resolve` of that key SHALL return that value with `stale: false` and SHALL NOT start another load; past the window it SHALL take the usual path. A successful refresh SHALL become the last good value with `fetchedAt` now and SHALL be persisted under the write policy. A `ProviderError` SHALL be logged as a warning and reported to `ProviderFallbackReporter` with the snapshot's `fetchedAt`; any other error SHALL only be logged as a warning. A refresh SHALL never cause an unhandled rejection.

#### Scenario: Requests during the refresh do not load again

- **GIVEN** a warm start served a snapshot and its refresh is still running
- **WHEN** `resolve` of the same key runs again
- **THEN** it returns the same payload with `stale: false` and `load` is not called again

#### Scenario: A hung refresh does not keep an old snapshot fresh

- **GIVEN** a warm start served a snapshot whose refresh never settles
- **WHEN** `resolve` of the same key runs after the snapshot passed the warm start window
- **THEN** `load` is called again and the usual path decides the result

#### Scenario: A successful refresh becomes the last good value

- **GIVEN** a warm start served a snapshot and its refresh resolves a new payload
- **WHEN** `resolve` of the key runs after the refresh and `load` then fails with a `ProviderError`
- **THEN** the refreshed payload is served with `stale: true` and the `fetchedAt` of the refresh, and the persist step ran for the refreshed payload

#### Scenario: A failed refresh is reported

- **GIVEN** a warm start served a snapshot and its refresh throws a `ProviderError`
- **WHEN** the refresh settles
- **THEN** the reporter receives the key, that error and the snapshot's `fetchedAt` once, and no rejection is unhandled

#### Scenario: A programming error in the refresh is only logged

- **GIVEN** a warm start served a snapshot and its refresh throws a plain `Error`
- **WHEN** the refresh settles
- **THEN** a warning is logged, the reporter is not called and no rejection is unhandled
