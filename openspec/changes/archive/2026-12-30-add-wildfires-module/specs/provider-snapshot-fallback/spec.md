# Spec Delta

## ADDED Requirements

### Requirement: Each wildfire section keeps its own snapshot

The four wildfire services SHALL use the fixed snapshot keys `wildfires-burned-area`, `wildfires-year-to-date`, `wildfires-land-cover` and `wildfires-emissions` under the existing write policy.

#### Scenario: Outage of one section

- **GIVEN** a snapshot stored for `wildfires-emissions` and its chart failing
- **WHEN** the four endpoints are requested
- **THEN** only `emissions` answers with `meta.stale: true`
