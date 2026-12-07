## ADDED Requirements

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
