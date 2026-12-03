## MODIFIED Requirements

### Requirement: Dependencies health covers every live provider

`DependenciesHealthController` SHALL run one indicator per live provider (`owid`, `copernicus-climate-pulse`, `noaa-lsa`, `gbif`, `world-bank`, `wgms`, `nsidc`), not one per category, keeping its Terminus-native body.

#### Scenario: All providers reachable

- **GIVEN** the injected HTTP client answering 200 for every URL
- **WHEN** `GET /api/v1/health/dependencies` is called
- **THEN** it answers `200` and `info` has `owid`, `copernicus-climate-pulse`, `noaa-lsa`, `gbif`, `world-bank`, `wgms` and `nsidc` all `up`

#### Scenario: One provider down

- **GIVEN** only the NOAA LSA URL failing
- **WHEN** the endpoint is called
- **THEN** it answers `503`, `error` has `noaa-lsa` `down` and `info` still has the other six `up`

#### Scenario: A new provider down

- **GIVEN** only the GBIF dataset URL, or only the World Bank probe URL, failing
- **WHEN** the endpoint is called
- **THEN** it answers `503` with `gbif` (or `world-bank`) `down` and the other six `up`

#### Scenario: The glacier providers down

- **GIVEN** only the WGMS `mb_ref.csv` URL, or only the NSIDC northern daily CSV URL, failing
- **WHEN** the endpoint is called
- **THEN** it answers `503` with `wgms` (or `nsidc`) `down` and the other six `up`

#### Scenario: Probes use HEAD

- **WHEN** the indicators of the file and API providers check
- **THEN** their requests use method `HEAD`, with a 3000 ms timeout and the API `User-Agent`, at `{base URL}/<file>.csv` for Copernicus and NOAA LSA, at `{GBIF_BASE_URL}/dataset/<datasetKey>` for GBIF and at `{WORLD_BANK_BASE_URL}/country/WLD?format=json` for the World Bank, at `{WGMS_BASE_URL}/mb_ref.csv` for WGMS and at `{NSIDC_BASE_URL}/north/daily/data/N_seaice_extent_daily_v4.0.csv` for NSIDC

#### Scenario: Swagger example

- **WHEN** the endpoint's Swagger example is read
- **THEN** it lists all seven keys

#### Scenario: Liveness is untouched

- **WHEN** the liveness controller test runs
- **THEN** `HealthController` still takes no provider dependency and `GET /api/v1/health` calls no provider
