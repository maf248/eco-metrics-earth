## ADDED Requirements

### Requirement: Each live air quality section keeps its own snapshot

The PM2.5 and emissions services SHALL use their own fixed snapshot keys, `air-quality-pm25` and `air-quality-emissions`, under the existing write policy. The static air quality endpoints SHALL use none.

#### Scenario: Stale snapshot per section

- **GIVEN** a snapshot stored for `air-quality-pm25` and that chart failing
- **WHEN** both endpoints are requested
- **THEN** PM2.5 answers `200` with `meta.stale: true` and emissions answer fresh
