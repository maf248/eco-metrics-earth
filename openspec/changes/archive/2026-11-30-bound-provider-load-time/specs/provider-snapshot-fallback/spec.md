## ADDED Requirements

### Requirement: A provider load has a total time limit

`resolve` SHALL wait at most 7 seconds for `load()`, whatever number of requests and retries it makes, and SHALL then treat it as failed with a `ProviderError`, so that a snapshot normally reaches the web before its 10 second read timeout (a bucket that is slow at the same time can exceed it). It SHALL NOT change the outcome of a load that ends within the limit, and a load that ends after it SHALL NOT cause an unhandled rejection.

#### Scenario: Hung provider with a snapshot

- **GIVEN** `load` never settles and the store holds a snapshot
- **WHEN** 7 seconds pass
- **THEN** the snapshot is returned with `stale: true` and the failure is reported

#### Scenario: Hung provider without a snapshot

- **GIVEN** `load` never settles and nothing is stored
- **WHEN** 7 seconds pass
- **THEN** a `ProviderError` that names the limit is thrown

#### Scenario: Slow load within the limit

- **GIVEN** `load` resolves just before 7 seconds
- **WHEN** `resolve` runs
- **THEN** the fresh payload is returned with `stale: false`

#### Scenario: Load fails after the limit

- **GIVEN** a snapshot was served because the limit passed
- **WHEN** `load` rejects later
- **THEN** the rejection is handled and nothing else is reported
