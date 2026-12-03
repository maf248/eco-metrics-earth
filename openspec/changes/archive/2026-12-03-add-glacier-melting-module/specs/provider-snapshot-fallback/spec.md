## ADDED Requirements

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
