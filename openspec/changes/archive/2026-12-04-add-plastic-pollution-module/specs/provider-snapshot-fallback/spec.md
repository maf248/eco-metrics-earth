## ADDED Requirements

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
