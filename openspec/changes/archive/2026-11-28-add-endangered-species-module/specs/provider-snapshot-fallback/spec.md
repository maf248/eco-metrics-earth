## ADDED Requirements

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
