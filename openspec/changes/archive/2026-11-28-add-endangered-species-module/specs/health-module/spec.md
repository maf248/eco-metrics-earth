## MODIFIED Requirements

### Requirement: Dependencies health covers every live provider

`DependenciesHealthController` SHALL run one indicator per live provider (`owid`, `copernicus-climate-pulse`, `noaa-lsa`, `gbif`, `world-bank`), not one per category, keeping its Terminus-native body.

#### Scenario: All providers reachable

- **GIVEN** the injected HTTP client answering 200 for every URL
- **WHEN** `GET /api/v1/health/dependencies` is called
- **THEN** it answers `200` and `info` has `owid`, `copernicus-climate-pulse`, `noaa-lsa`, `gbif` and `world-bank` all `up`

#### Scenario: One provider down

- **GIVEN** only the NOAA LSA URL failing
- **WHEN** the endpoint is called
- **THEN** it answers `503`, `error` has `noaa-lsa` `down` and `info` still has the other four `up`

#### Scenario: A new provider down

- **GIVEN** only the GBIF dataset URL, or only the World Bank probe URL, failing
- **WHEN** the endpoint is called
- **THEN** it answers `503` with `gbif` (or `world-bank`) `down` and the other four `up`

#### Scenario: Probes use HEAD

- **WHEN** the indicators of the file and API providers check
- **THEN** their requests use method `HEAD`, with a 3000 ms timeout and the API `User-Agent`, at `{base URL}/<file>.csv` for Copernicus and NOAA LSA, at `{GBIF_BASE_URL}/dataset/<datasetKey>` for GBIF and at `{WORLD_BANK_BASE_URL}/country/WLD?format=json` for the World Bank

#### Scenario: Swagger example

- **WHEN** the endpoint's Swagger example is read
- **THEN** it lists all five keys

#### Scenario: Liveness is untouched

- **WHEN** the liveness controller test runs
- **THEN** `HealthController` still takes no provider dependency and `GET /api/v1/health` calls no provider
