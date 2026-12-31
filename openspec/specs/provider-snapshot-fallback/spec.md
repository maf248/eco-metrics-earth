# provider-snapshot-fallback Specification

## Purpose

Define how the API keeps the last good payload of each provider-backed category in Cloud Storage and serves it, flagged as stale, when the provider fails.

## Requirements

### Requirement: A storage port abstracts snapshot persistence

The API SHALL define, in `apps/api/src/common/snapshots/`, a `SnapshotStore` interface (`stat`, `read`, `write`) behind the injection token `SNAPSHOT_STORE`, with a GCS implementation and a disabled implementation, and a `ProviderSnapshotService` exposing `resolve<T>(key, load)` that returns `{ payload, fetchedAt, stale }`. Nothing in `common/snapshots/` SHALL import from `modules/` or reference a specific provider. A provider-backed category SHALL opt in by calling `resolve` around its existing assembly, with no other storage code. A `key` SHALL match `/^[a-z0-9-]+$/`. `stat` SHALL return only the stored `fetchedAt` and `contentHash` without downloading the payload.

#### Scenario: A category opts in with one call

- **GIVEN** a category service whose assembly is `() => Promise<R>`
- **WHEN** it calls `resolve('my-category', assembly)`
- **THEN** it receives `{ payload: R, fetchedAt, stale }` and needs no store, hash or timestamp code of its own

#### Scenario: Invalid key is rejected

- **WHEN** `resolve('Bad Key!', load)` is called
- **THEN** it throws before any store or provider call

#### Scenario: Disabled store does nothing

- **GIVEN** the disabled store
- **WHEN** `stat`, `read` and `write` are called
- **THEN** `stat` and `read` resolve `undefined`, `write` resolves without effect, and no network access happens

### Requirement: A successful provider fetch is served fresh and remembered

When `load()` succeeds, `resolve` SHALL return its result with `stale: false` and `fetchedAt` set to the current time, and SHALL remember `{ payload, fetchedAt }` in memory as the last good value of that key.

#### Scenario: Fresh result

- **GIVEN** `load` resolves a payload
- **WHEN** `resolve('cat', load)` runs
- **THEN** it returns that payload with `stale: false` and an ISO `fetchedAt` equal to the call time

#### Scenario: Last good value survives a later failure in the same instance

- **GIVEN** a first `resolve` succeeded and `load` now throws a `ProviderError`
- **WHEN** `resolve` runs again
- **THEN** it returns the first payload with `stale: true` and the first `fetchedAt`, without reading the store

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

### Requirement: The GCS store writes one JSON object per key under the environment prefix

`GcsSnapshotStore` SHALL read and write the object `<SNAPSHOT_PREFIX>/<key>.json` in the bucket `SNAPSHOT_BUCKET`, with content type `application/json`, the `fetchedAt` and `contentHash` also set as custom object metadata, non-resumable uploads, bounded retries, and authentication through Application Default Credentials only (no key file, no secret). `stat` SHALL read object metadata only. A missing object SHALL resolve `undefined` for `stat` and `read`. A stored object that is not valid JSON of the expected shape SHALL be treated as missing with a warning.

#### Scenario: Object path includes the environment prefix

- **GIVEN** prefix `development` and key `energy-sources`
- **WHEN** a snapshot is written
- **THEN** the object `development/energy-sources.json` is created in the configured bucket

#### Scenario: Environments do not collide

- **GIVEN** two stores with prefixes `production` and `development` and the same key
- **WHEN** both write
- **THEN** they write different objects

#### Scenario: Stat uses metadata only

- **WHEN** `stat('energy-sources')` runs
- **THEN** it returns `{ fetchedAt, contentHash }` from object metadata and does not download the object body

#### Scenario: Missing object

- **GIVEN** no object exists for the key
- **WHEN** `stat` and `read` run
- **THEN** both resolve `undefined` without a warning

#### Scenario: Corrupt object

- **GIVEN** the object body is not valid snapshot JSON
- **WHEN** `read` runs
- **THEN** it resolves `undefined` and a warning is logged

#### Scenario: Tests need no GCP

- **WHEN** the API unit suite runs
- **THEN** the GCS client is stubbed or injected and no network or credentials are used

### Requirement: Persistence is configured by validated environment variables

The API SHALL validate `SNAPSHOT_BUCKET` (optional, empty allowed, a valid GCS bucket name) and `SNAPSHOT_PREFIX` (kebab-case, validated whenever it is set, and required when `SNAPSHOT_BUCKET` is non-empty) in the Joi schema and expose them through `AppConfigService.snapshotBucket` and `snapshotPrefix` (`string | undefined`). `SnapshotsModule` SHALL provide the GCS store when both are set and the disabled store otherwise, logging which one at boot. `.env.example` and the `README.md` environment table SHALL document both variables.

#### Scenario: Unset bucket disables persistence

- **GIVEN** `SNAPSHOT_BUCKET` unset or empty
- **WHEN** the application boots
- **THEN** validation passes, `SNAPSHOT_STORE` is the disabled store and the BFF behaves as before this change

#### Scenario: Bucket without prefix fails fast

- **GIVEN** `SNAPSHOT_BUCKET=my-bucket` and `SNAPSHOT_PREFIX` unset
- **WHEN** the configuration is validated
- **THEN** validation fails with a message naming `SNAPSHOT_PREFIX`

#### Scenario: Invalid values are rejected

- **GIVEN** `SNAPSHOT_BUCKET=Bad Bucket!` or `SNAPSHOT_PREFIX=Prod/Env`
- **WHEN** the configuration is validated
- **THEN** validation fails

#### Scenario: Both set enables the GCS store

- **GIVEN** `SNAPSHOT_BUCKET=my-bucket` and `SNAPSHOT_PREFIX=production`
- **WHEN** the module is built
- **THEN** `SNAPSHOT_STORE` is the GCS store for that bucket and prefix

#### Scenario: Docs list the variables

- **WHEN** `.env.example` and the `README.md` environment table are read
- **THEN** both describe `SNAPSHOT_BUCKET` and `SNAPSHOT_PREFIX`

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

### Requirement: Deploy wiring and the bucket runbook

`deploy-api.yml` SHALL read an optional repository variable `SNAPSHOT_BUCKET` (not part of the pre-flight required list) and, when it is non-empty, pass `SNAPSHOT_BUCKET=<value>` and `SNAPSHOT_PREFIX=<target>` (`production` or `development`) to the service, passing neither when it is empty. No secret or key SHALL be introduced. `docs/deploy/cloud-run.md` SHALL contain a one-time setup section with copy-paste Cloud Shell commands that: create the bucket in `us-central1` with Standard class, uniform bucket-level access, enforced public access prevention and soft delete disabled; grant `roles/storage.objectAdmin` on that bucket only to the Cloud Run runtime service account (reusing the runbook's runtime-SA discovery command); and set the `SNAPSHOT_BUCKET` repository variable. It SHALL also document the verification command `gcloud storage ls gs://<bucket>/development/`, the free-tier limits, the Cloud Shell commands that create a US$1 monthly budget for the project with alert thresholds at 10%, 50% and 100% (including enabling `billingbudgets.googleapis.com` and finding the billing account), a note that the alert only notifies, does not cap spending and lags by hours, where to see Cloud Storage usage (Billing reports and the bucket Observability tab), and the rollout order (setup, push to `develop`, verify the dev service, then the `develop` to `main` pull request).

#### Scenario: Variable unset

- **GIVEN** the `SNAPSHOT_BUCKET` repository variable unset
- **WHEN** the deploy workflow runs
- **THEN** the pre-flight check passes and no `SNAPSHOT_*` env var is passed

#### Scenario: Variable set

- **GIVEN** `SNAPSHOT_BUCKET=my-bucket`
- **WHEN** the workflow deploys target `development`
- **THEN** the service receives `SNAPSHOT_BUCKET=my-bucket` and `SNAPSHOT_PREFIX=development`, and for `production` the prefix is `production`

#### Scenario: Runbook is runnable

- **WHEN** the new runbook section is read
- **THEN** it contains the bucket creation, IAM binding, budget, variable and verification commands with every flag named above, and states that the setup precedes the first push to `develop`

#### Scenario: Unsetting the variable

- **WHEN** the runbook troubleshooting is read
- **THEN** it explains that unsetting the variable does not remove the env vars already deployed and gives the `--remove-env-vars` command

### Requirement: Each ocean health section keeps its own snapshot

Each of the five ocean-health services SHALL use its own fixed snapshot key, so a provider outage serves the stored last good payload of that section only, under the existing write policy.

#### Scenario: Stale snapshot per section

- **GIVEN** a snapshot stored for `ocean-health-sea-surface-temperature` and the Copernicus transport failing
- **WHEN** that endpoint is requested
- **THEN** it answers `200` with `meta.stale: true` while the OWID-backed endpoints answer fresh

#### Scenario: No snapshot is a 502 for that section only

- **GIVEN** no snapshot for `ocean-health-sea-level` and the NOAA LSA transport failing
- **WHEN** all endpoints are requested
- **THEN** only `sea-level` answers `502`

#### Scenario: Keys are valid and fixed

- **WHEN** the five keys are validated against the snapshot key pattern
- **THEN** every key matches `^[a-z0-9-]+$` and is a developer constant (`ocean-health-sea-surface-temperature`, `-sea-surface-anomaly`, `-heat-content`, `-sea-level`, `-ph`)

#### Scenario: Write policy and tests

- **WHEN** the section snapshots are persisted in tests
- **THEN** the existing write policy applies unchanged and the stub `SnapshotStore` is used, never GCP

#### Scenario: A plain Error is not masked

- **GIVEN** a builder throwing a plain `Error`
- **WHEN** the endpoint is requested
- **THEN** the response is `500`, never a snapshot

### Requirement: Each endangered species section keeps its own snapshot

Each of the three endangered-species services SHALL use its own fixed snapshot key (`endangered-species-red-list`, `endangered-species-living-planet-index`, `endangered-species-threatened-by-country`), so a provider outage serves the stored last good payload of that section only, under the existing write policy.

#### Scenario: Stale snapshot per section

- **GIVEN** a snapshot stored for `endangered-species-red-list` and the GBIF transport failing
- **WHEN** that endpoint is requested
- **THEN** it answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt` while the other two endpoints answer fresh

#### Scenario: A partial GBIF failure never reaches the snapshot

- **GIVEN** nine of the ten GBIF requests succeeding and one failing
- **WHEN** the endpoint is requested with a stored snapshot
- **THEN** the stored snapshot is served as stale and no partial payload is written

#### Scenario: No snapshot is a 502 for that section only

- **GIVEN** no snapshot for `endangered-species-threatened-by-country` and the World Bank transport failing
- **WHEN** all three endpoints are requested
- **THEN** only `threatened-by-country` answers `502`

#### Scenario: Keys are valid and fixed

- **WHEN** the three keys are validated against the snapshot key pattern
- **THEN** every key matches `^[a-z0-9-]+$` and is a developer constant

#### Scenario: Write policy and tests

- **WHEN** the section snapshots are persisted in tests
- **THEN** the existing write policy applies unchanged and the stub `SnapshotStore` is used, never GCP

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

### Requirement: Each live air quality section keeps its own snapshot

The PM2.5 and emissions services SHALL use their own fixed snapshot keys, `air-quality-pm25` and `air-quality-emissions`, under the existing write policy. The static air quality endpoints SHALL use none.

#### Scenario: Stale snapshot per section

- **GIVEN** a snapshot stored for `air-quality-pm25` and that chart failing
- **WHEN** both endpoints are requested
- **THEN** PM2.5 answers `200` with `meta.stale: true` and emissions answer fresh

### Requirement: Each live glacier melting section keeps its own snapshot

The WGMS and NSIDC services SHALL use their own fixed snapshot keys, `glacier-melting-reference-glaciers` and `glacier-melting-sea-ice`, under the existing write policy, so a provider outage serves the stored last good payload of that section only. The two static GlaMBIE endpoints SHALL use none.

#### Scenario: Stale snapshot per section

- **GIVEN** a snapshot stored for `glacier-melting-sea-ice` and the NSIDC transport failing
- **WHEN** all four glacier melting endpoints are requested
- **THEN** `sea-ice` answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`, while `reference-glaciers` answers fresh and the two static endpoints answer without `stale`

#### Scenario: A partial NSIDC failure never reaches the snapshot

- **GIVEN** three of the four NSIDC files loading and one failing, with a stored snapshot
- **WHEN** `sea-ice` is requested
- **THEN** the stored snapshot is served as stale and no partial payload is written

#### Scenario: A changed WGMS file is a provider failure

- **GIVEN** a stored snapshot and `mb_ref.csv` answering with a changed header
- **WHEN** `reference-glaciers` is requested
- **THEN** it answers `200` with `meta.stale: true` and the failure is reported once per window by `ProviderFallbackReporter`

#### Scenario: Keys are valid and fixed

- **WHEN** the two keys are validated against the snapshot key pattern
- **THEN** every key matches `^[a-z0-9-]+$` and is a developer constant

#### Scenario: Write policy and tests

- **WHEN** the section snapshots are persisted in tests
- **THEN** the existing write policy applies unchanged and the stub `SnapshotStore` is used, never GCP

### Requirement: The live plastic pollution section keeps its own snapshot

The countries service SHALL use its own fixed snapshot key, `plastic-pollution-countries`, under the existing write policy, so an OWID outage serves the stored last good payload of that section only. The four bundled OECD endpoints SHALL use none.

#### Scenario: Stale snapshot for the countries section

- **GIVEN** a snapshot stored for `plastic-pollution-countries` and the OWID transport failing
- **WHEN** all five plastic pollution endpoints are requested
- **THEN** `countries` answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`, while the four bundled endpoints answer without `stale`

#### Scenario: A changed chart is a provider failure

- **GIVEN** a stored snapshot and a chart whose unit or year changed
- **WHEN** `countries` is requested
- **THEN** it answers `200` with `meta.stale: true` and the failure is reported once per window by `ProviderFallbackReporter`

#### Scenario: Key is valid and fixed

- **WHEN** the key is validated against the snapshot key pattern
- **THEN** it matches `^[a-z0-9-]+$` and is a developer constant

#### Scenario: Write policy and tests

- **WHEN** the section snapshot is persisted in tests
- **THEN** the existing write policy applies unchanged and the stub `SnapshotStore` is used, never GCP

### Requirement: Each live reforestation section keeps its own snapshot

The two live reforestation services SHALL use the fixed snapshot keys `reforestation-forest-composition` and `reforestation-forest-expansion` under the existing write policy, so an outage serves the stored payload of that section only. The bundled `restoration` and `mangroves` endpoints SHALL use none.

#### Scenario: Stale snapshot for one section

- **GIVEN** a snapshot stored for `reforestation-forest-composition` and the FAOSTAT transport failing
- **WHEN** the four reforestation endpoints are requested
- **THEN** `forest-composition` answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`, and the others answer without `stale`

#### Scenario: A changed layout is a provider failure

- **GIVEN** a stored snapshot and a FAOSTAT zip whose header changed
- **WHEN** `forest-composition` is requested
- **THEN** it answers `200` with `meta.stale: true` and the failure is reported once per window by `ProviderFallbackReporter`

#### Scenario: Keys are valid and fixed

- **WHEN** the two keys are validated against the snapshot key pattern
- **THEN** each matches `^[a-z0-9-]+$` and is a developer constant

#### Scenario: No mangrove key

- **WHEN** the snapshot keys of the module are listed
- **THEN** there is no `reforestation-mangroves` key and the existing write policy applies unchanged with the stub `SnapshotStore`, never GCP

### Requirement: A slow FAOSTAT load still fills the provider cache

A load that exceeds the 7 s limit SHALL count as a provider failure without aborting its request, so the client cache fills for the next attempt.

#### Scenario: Slow load

- **GIVEN** a FAOSTAT load that takes longer than the limit
- **WHEN** the next request starts
- **THEN** the parsed file that already arrived is served from the cache and not requested again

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

While a key's background refresh runs and its last good value is within the warm start window, `resolve` of that key SHALL return that value with `stale: false` and SHALL NOT start another load; past the window it SHALL take the usual path. A successful refresh SHALL become the last good value with `fetchedAt` now and SHALL be persisted under the write policy. Every failure SHALL be logged as a warning; only a `ProviderError` that is not an `OutboundTimeoutError` SHALL also be reported to `ProviderFallbackReporter` with the snapshot's `fetchedAt`. A refresh SHALL never cause an unhandled rejection.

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

- **GIVEN** a warm start served a snapshot and its refresh throws a `ProviderError` that is not an `OutboundTimeoutError`
- **WHEN** the refresh settles
- **THEN** the reporter receives the key, that error and the snapshot's `fetchedAt` once, and no rejection is unhandled

#### Scenario: A timed-out refresh is only logged

- **GIVEN** a warm start served a snapshot and its refresh throws an `OutboundTimeoutError`
- **WHEN** the refresh settles
- **THEN** a warning naming the key and the error is logged, the reporter is not called and no rejection is unhandled

#### Scenario: A timed-out refresh leaves the next request on the usual path

- **GIVEN** a warm start served a snapshot and its refresh threw an `OutboundTimeoutError`
- **WHEN** `resolve` of the key runs again and `load` fails with a `ProviderError`
- **THEN** `load` was called again, the snapshot is served with `stale: true`, and the reporter receives that error once

#### Scenario: A programming error in the refresh is only logged

- **GIVEN** a warm start served a snapshot and its refresh throws a plain `Error`
- **WHEN** the refresh settles
- **THEN** a warning is logged, the reporter is not called and no rejection is unhandled

### Requirement: A failure with nothing to serve names its snapshot key

When `resolve` has no snapshot to serve for a `ProviderError`, it SHALL throw a `ProviderUnavailableError` (a `ProviderError`) whose `snapshotKey` is the key, whose `cause` is the original error and whose message is `No data to serve for "<key>": <cause name>: <cause message>`. The endpoint answer SHALL stay the constant `502` body.

#### Scenario: The 502 names the section

- **GIVEN** the provider of `ocean-health-sea-level` fails and nothing is stored
- **WHEN** `GET /api/v1/ocean-health/sea-level` is called
- **THEN** the response is the constant `502` body, and the error handled by the filter is a `ProviderUnavailableError` with `snapshotKey` `ocean-health-sea-level`

### Requirement: Each wildfire section keeps its own snapshot

The four wildfire services SHALL use the fixed snapshot keys `wildfires-burned-area`, `wildfires-year-to-date`, `wildfires-land-cover` and `wildfires-emissions` under the existing write policy.

#### Scenario: Outage of one section

- **GIVEN** a snapshot stored for `wildfires-emissions` and its chart failing
- **WHEN** the four endpoints are requested
- **THEN** only `emissions` answers with `meta.stale: true`
