# endangered-species-api Specification

## Purpose

Defines the three endangered species endpoints of the API, one per provider: the Red List counts, the Living Planet Index and the threatened species by country.

## Requirements

### Requirement: Three section endpoints, each with its own provider and envelope

The API SHALL expose, under the global prefix and the `endangered-species` controller, three `GET` endpoints that take no parameters: `/api/v1/endangered-species/red-list` (GBIF), `/api/v1/endangered-species/living-planet-index` (OWID) and `/api/v1/endangered-species/threatened-by-country` (World Bank). Each SHALL answer with the `ApiResponse` envelope (`success`, `data`, `status: 200`, `meta.source` with the provider's publisher definition and the payload's own `lastUpdated`, `meta.fetchedAt`, `meta.stale`), built with `buildProviderEnvelope` for GBIF and the World Bank and `buildOwidEnvelope` for OWID. Each SHALL be documented with `@ApiOperation`, `@ApiOkResponse` and `@ApiBadGatewayResponse`. `EndangeredSpeciesModule` SHALL import `GbifModule`, `WorldBankModule`, `OwidModule` and `SnapshotsModule` and SHALL be imported in `AppModule`.

#### Scenario: Red list payload

- **GIVEN** the GBIF fixtures
- **WHEN** `GET /api/v1/endangered-species/red-list` is called
- **THEN** it answers `200` with `meta.source.provider` "GBIF", `meta.source.license` "CC BY 4.0" and `meta.stale` false
- **AND** `data.counts` has the eight codes in the order LC, NT, VU, EN, CR, EW, EX, DD with the overall counts
- **AND** `data.groups` has eight entries in the order mammals, birds, amphibians, reptiles, fishes, insects, plants, fungi, each with its counts
- **AND** `data.dataset` has the title, DOI `10.15468/0qnb58`, URL and the release date, and `data.origin` is the IUCN origin

#### Scenario: Living Planet Index payload

- **GIVEN** the OWID fixtures
- **WHEN** `GET /api/v1/endangered-species/living-planet-index` is called
- **THEN** it answers `200` with `meta.source.provider` "Our World in Data"
- **AND** `data.regions` has six entries, the World first, then Africa, Asia and Pacific, Europe and Central Asia, Latin America and the Caribbean and North America
- **AND** every region's `central`, `lower` and `upper` have one entry per year from `startYear` (1970) to `endYear` (2022) and the World's 1970 values are 1

#### Scenario: Threatened by country payload

- **GIVEN** the World Bank fixtures
- **WHEN** `GET /api/v1/endangered-species/threatened-by-country` is called
- **THEN** it answers `200` with `meta.source.provider` "World Bank Open Data"
- **AND** `data.year` is 2022 and `data.countries` holds the countries only, sorted by name, each with `mammals`, `birds`, `fish` and `plants` as a count or `null`
- **AND** no total is present and no aggregate (`WLD`, regions) is listed

#### Scenario: No parameters

- **WHEN** any of the three endpoints is called with a query string
- **THEN** the query is ignored and the answer is the same

#### Scenario: Swagger

- **WHEN** the generated OpenAPI document is read
- **THEN** the three operations list a `200` and a `502`

### Requirement: Provider failures are 502 and each section is isolated

Any provider failure (transport, status, invalid content) in a section SHALL be a `ProviderError` answered `502` with the constant body, and SHALL NOT affect the other two endpoints. Unexpected errors SHALL stay `500`.

#### Scenario: GBIF down, no snapshot

- **GIVEN** the GBIF transport failing and no stored snapshot
- **WHEN** the three endpoints are requested
- **THEN** only `red-list` answers `502` and the other two answer `200`

#### Scenario: World Bank returns unusable content

- **GIVEN** the World Bank answering `200` with an HTML body
- **WHEN** `threatened-by-country` is requested
- **THEN** it answers `502`

#### Scenario: A plain Error is not masked

- **GIVEN** a builder throwing a plain `Error`
- **WHEN** the endpoint is requested
- **THEN** the response is `500`, never a snapshot

### Requirement: OWID registers the category and the Living Planet Index origin once

The Living Planet Index service SHALL call `OwidProviderStatus.registerCategory('endangered-species', [<WWF and ZSL origin>])` in its constructor and `recordProviderUpdate(updatedAt)` after each fresh assembly, with `updatedAt` from the indicator metadata of the central estimate (`1324884`). The origin SHALL be a static `DataSourceOrigin` constant: producer "World Wildlife Fund and Zoological Society of London", title "Living Planet Index", URL `https://www.livingplanetindex.org/latest_results`, license CC BY-SA 4.0 (the producers' data policy for published trends), citation "WWF (2026) Living Planet Report 2026 - The Science of Hope. WWF, Gland, Switzerland.", a notice crediting WWF and ZSL via Our World in Data, and a disclaimer that "Living Planet Index" is a WWF trademark and that its use does not imply endorsement by WWF or ZSL. The same constant SHALL feed the catalog and `data.origin`. The module SHALL NOT declare a second `owid` entry.

#### Scenario: Single OWID entry

- **WHEN** the catalog is collected with every OWID-backed category
- **THEN** exactly one entry has id `owid`, its categories include `endangered-species` and its origins include the Living Planet Index origin, sorted by producer then title

#### Scenario: Both new providers are listed

- **WHEN** the catalog is collected
- **THEN** it also lists `gbif` and `world-bank`, each with category `endangered-species` and its origins

#### Scenario: Update is recorded only for fresh results

- **GIVEN** a snapshot served because OWID failed
- **WHEN** the endpoint answers
- **THEN** `recordProviderUpdate` was not called for that request

### Requirement: The Living Planet Index is served as aligned estimates for a fixed set of regions

The Living Planet Index service SHALL request the chart `global-living-planet-index` on the chart tab through the name-addressed client method, with the six entity names World, Africa, Asia and Pacific, Europe and Central Asia, Latin America and the Caribbean and North America and the columns `lpi_final` (central), `ci_high` (upper) and `ci_low` (lower). It SHALL serve the six regions in that order, with a stable slug as the region code, aligned to one shared year range with `null` for a year without a value, rounded to four decimals, and SHALL throw `ProviderDataError` when an entity is missing, a column is missing, or the World's first-year value is not 1.

#### Scenario: Year alignment

- **GIVEN** the LPI fixture
- **WHEN** the payload is built
- **THEN** every region's arrays have `endYear - startYear + 1` entries and a missing value is `null`

#### Scenario: Missing region

- **GIVEN** a fixture without "Europe and Central Asia"
- **WHEN** the payload is built
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Freshwater, Marine and Terrestrial are not served

- **GIVEN** a CSV that also contains those three entities
- **WHEN** the payload is built
- **THEN** none of them appears

#### Scenario: Index values

- **GIVEN** the captured chart
- **WHEN** the payload is built
- **THEN** the World's 2022 central estimate is about 0.268 and Latin America and the Caribbean about 0.051

### Requirement: The threatened species payload carries reported values only

The World Bank service SHALL assemble `data` from the parsed result: the year, the countries sorted by name with a count or `null` per group, and the two origins; it SHALL NOT compute a total or any percentage. `lastUpdated` SHALL be the World Bank's `meta.lastupdated`.

#### Scenario: Missing values stay null

- **GIVEN** a country without a value for plants
- **WHEN** the payload is built
- **THEN** its `plants` is `null`

#### Scenario: Sorted by name

- **WHEN** the payload is built
- **THEN** the countries are in ascending name order

### Requirement: The red list payload is built from verified counts

The red list service SHALL build `RedListData` with a pure exported builder from the parsed GBIF result: the eight overall counts, the eight groups in the fixed order with their display names ("Mammals", "Birds", "Amphibians", "Reptiles", "Fishes", "Insects", "Plants", "Fungi"), the dataset identity (title, DOI, dataset URL, release date from `pubDate`) and the origin. `lastUpdated` SHALL be the dataset's `modified` timestamp. It SHALL call `GbifStatus.registerCategory` in its constructor and `recordRetrieval`/update after each fresh assembly.

#### Scenario: Builder is pure

- **GIVEN** the parsed fixture
- **WHEN** the builder runs twice
- **THEN** the results are deeply equal and the input is not mutated

#### Scenario: Counts add up

- **GIVEN** the parsed fixture
- **WHEN** the payload is built
- **THEN** the overall counts sum to 175,794 and no group's counts exceed its response `count`

### Requirement: Tests use fixtures with zero network calls

Tests of the parsers, builders, services and controller SHALL use fixtures captured once from the exact URLs the services request (GBIF dataset, overall and group searches, four World Bank indicators, the LPI chart and the indicator metadata), the transport stubbed through `OUTBOUND_FETCH`, and no network.

#### Scenario: No network

- **WHEN** `npx nx test api` runs
- **THEN** no test reaches a provider and no test emits a warning or error

#### Scenario: Fixtures and module wiring

- **WHEN** the fixtures folder and the `AppModule` compile test are inspected
- **THEN** fixtures live under `apps/api/__tests__/endangered-species/fixtures/` with a README noting the capture date and every hand edit, and `AppModule` compiles with `EndangeredSpeciesModule`

#### Scenario: Coverage

- **WHEN** the api coverage runs
- **THEN** the 80% statements, functions and lines thresholds hold with the new code
