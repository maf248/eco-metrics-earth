# world-bank-open-data-provider Specification

## Purpose

Defines how the API reads, checks and credits the threatened species indicators of World Bank Open Data.

## Requirements

### Requirement: A World Bank client reads the threatened species indicators for 2022

The API SHALL provide a `WorldBankClient` (in `apps/api/src/modules/providers/world-bank/`) that reads four indicators through the shared `OutboundHttpClient` and `getJson`, with no API key: `GET {WORLD_BANK_BASE_URL}/country/all/indicator/<id>?format=json&per_page=500&date=2022` for `EN.MAM.THRD.NO` (mammals), `EN.BIR.THRD.NO` (birds), `EN.FSH.THRD.NO` (fish) and `EN.HPT.THRD.NO` (higher plants). `WORLD_BANK_BASE_URL` defaults to `https://api.worldbank.org/v2`. The year 2022 and the indicator ids SHALL be developer constants. The parsed result SHALL be cached for `WORLD_BANK_CACHE_TTL_SECONDS` (default 604800) and callers SHALL always receive a copy.

#### Scenario: Four requests for one year

- **WHEN** the client assembles the result
- **THEN** it makes four requests, one per indicator id, each with `date=2022` and `format=json`

#### Scenario: Reported values per country

- **GIVEN** the captured responses
- **WHEN** they are parsed
- **THEN** Brazil has 97 mammals, 155 birds, 360 fish and 1,346 plants and Argentina 39, 54, 83 and 73

#### Scenario: Results are cached and copied

- **GIVEN** a successful assembly
- **WHEN** the client is called again within the TTL
- **THEN** no further request is made and mutating the first result does not change the second

#### Scenario: One failed indicator fails the whole read

- **GIVEN** the fish request failing after the transport's retries
- **WHEN** the client assembles the result
- **THEN** it rejects with a `ProviderError` and nothing is cached

### Requirement: The World Bank parser keeps countries and drops aggregates

`world-bank.parser.ts` SHALL be pure and SHALL accept the `[meta, rows]` shape. A row is a country when its `countryiso3code` is a key of the shared `ISO3_TO_ISO2` or is `XKX`, which SHALL be mapped to the entity code `OWID_KOS`; every other row (regions, income groups, the world aggregate `WLD`) SHALL be dropped. A row's `date` SHALL equal `"2022"` and its `value` SHALL be a finite non-negative number or `null`. A country whose four values are all `null` SHALL be dropped. The result SHALL carry `meta.lastupdated` as an ISO timestamp. It SHALL throw `ProviderDataError` on a response that is not a two-element array, on a row with a different year, on a non-numeric non-null value, or when no country has a value.

#### Scenario: Aggregates are dropped

- **GIVEN** rows for `WLD`, `LAC`, `HIC` and `BRA`
- **WHEN** they are parsed
- **THEN** only Brazil remains

#### Scenario: Kosovo keeps the map key

- **GIVEN** a row with `countryiso3code` `XKX`
- **WHEN** it is parsed
- **THEN** the country code is `OWID_KOS`

#### Scenario: A missing group is null, not zero

- **GIVEN** a country with a value for mammals and `null` for plants
- **WHEN** it is parsed
- **THEN** plants is `null` and mammals keeps its number

#### Scenario: A different year is refused

- **GIVEN** a row with `date` `"2018"` in a request for 2022
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Update date

- **GIVEN** `meta.lastupdated` `2026-11-11`
- **WHEN** it is parsed
- **THEN** `lastUpdated` is `2026-11-11T00:00:00.000Z`

### Requirement: World Bank Open Data is declared once as a live data source

`WorldBankStatus` (decorated with `@DataSourceContributor()`) SHALL be the single place that declares the World Bank as a live provider: id `world-bank`, the shared `WORLD_BANK_PUBLISHER` (provider "World Bank Open Data", license "CC BY 4.0", source URL `https://data.worldbank.org`), the categories that registered, `lastUpdated` from the latest recorded `meta.lastupdated` with basis `provider` (the application start until one is recorded), and two origins listing the registered categories: "The IUCN Red List of Threatened Species" by IUCN and UNEP-WCMC (mammals, birds and plants) and FishBase (fish), each with the World Bank license CC BY 4.0 and its URL `https://datacatalog.worldbank.org/public-licenses#cc-by`, and a notice naming the source. The same constants SHALL feed the catalog and the payload's `data.origins`. It SHALL return no entry while no category has registered, and its id SHALL NOT collide with the static `waste-recycling` entry.

#### Scenario: Catalog entry

- **GIVEN** `endangered-species` registered
- **WHEN** the catalog is collected
- **THEN** it has one entry with id `world-bank`, category `endangered-species`, basis `provider` and both origins

#### Scenario: No collision

- **WHEN** the catalog is collected with the waste-recycling static dataset
- **THEN** every id is unique and the boot succeeds

### Requirement: World Bank reachability is one dependency indicator

The API SHALL provide a `WorldBankHealthIndicator` that probes with a `HEAD` request to `{WORLD_BANK_BASE_URL}/country/WLD?format=json` with the API `User-Agent` and a 3000 ms timeout and reports under the key `world-bank`.

#### Scenario: Reachable

- **GIVEN** the HTTP client answering 200 for the probe URL
- **WHEN** the indicator checks
- **THEN** `world-bank` is `up`

#### Scenario: Unreachable

- **GIVEN** the probe failing
- **WHEN** the indicator checks
- **THEN** `world-bank` is `down`

### Requirement: World Bank configuration is validated and documented

`WORLD_BANK_BASE_URL` (default `https://api.worldbank.org/v2`, validated like the other provider base URLs) and `WORLD_BANK_CACHE_TTL_SECONDS` (integer 3600 to 2592000, default 604800) SHALL be validated by the env schema, exposed by `AppConfigService`, and listed in `apps/api/.env.example`, the root `README.md` environment table and `apps/api/README.md`.

#### Scenario: Defaults

- **GIVEN** neither variable set
- **WHEN** the config is read
- **THEN** the base URL is `https://api.worldbank.org/v2` and the TTL is 604800

#### Scenario: Docs list both variables

- **WHEN** the env docs test compares the schema with `.env.example` and the READMEs
- **THEN** both variables appear in each
