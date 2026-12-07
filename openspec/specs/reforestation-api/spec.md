# reforestation-api Specification

## Purpose

TBD - created by archiving change add-reforestation-module. Update Purpose after archive.

## Requirements

### Requirement: Four independent read-only endpoints

The API SHALL expose `GET /api/v1/reforestation/forest-composition`, `/forest-expansion`, `/mangroves` and `/restoration`, none taking parameters, each with its own `ApiResponse` envelope and `meta.source`.

#### Scenario: Independence

- **GIVEN** the FAOSTAT host failing and no snapshot
- **WHEN** the four endpoints are called
- **THEN** `forest-composition` answers `502` and the other three answer `200`

#### Scenario: No parameters

- **WHEN** an endpoint is called with a query string
- **THEN** the answer is the same as without it

#### Scenario: Swagger documentation

- **WHEN** the controller is inspected
- **THEN** every endpoint has `@ApiOkResponse` and the two live ones also `@ApiBadGatewayResponse`

### Requirement: Live endpoints fall back to a snapshot or answer 502

`forest-composition` (FAOSTAT) and `forest-expansion` (Our World in Data) SHALL each resolve through `ProviderSnapshotService` with their own snapshot key, and a provider failure with no snapshot SHALL be a `502` with the constant provider-error body.

#### Scenario: Stale snapshot

- **GIVEN** a stored snapshot of `forest-composition` and FAOSTAT failing
- **WHEN** the endpoint is called
- **THEN** it answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`

#### Scenario: Unusable content

- **GIVEN** a provider answer that fails its parser and no snapshot
- **WHEN** the endpoint is called
- **THEN** it answers `502`

### Requirement: Forest composition payload

`forest-composition` SHALL return `startYear` 1990, `endYear`, `unit: 'hectares'`, `dataset`, `origin` and `entities` (World first, then countries by name) with year-aligned `planted` and `natural` arrays of whole hectares, `null` for a missing year.

#### Scenario: Shape

- **GIVEN** the committed trimmed zip fixture
- **WHEN** the endpoint is called
- **THEN** World is first, every array has `endYear - startYear + 1` items and the World 2025 values equal the file's thousand hectares times 1000

#### Scenario: Both components or neither

- **GIVEN** a country-year with planted forest but no naturally regenerating value
- **WHEN** the payload is built
- **THEN** both arrays hold `null` for that year

#### Scenario: Only the two categories are served

- **GIVEN** rows of `Primary Forest` and `Forest land` in the file
- **WHEN** the payload is built
- **THEN** the entities carry neither

#### Scenario: Aggregates and former states are excluded

- **GIVEN** rows for `China`, `China, mainland`, `Sudan (former)`, `Africa` and `Low income`
- **WHEN** the payload is built
- **THEN** only `China` (code `CHN`) appears

#### Scenario: Update date

- **GIVEN** a response with a `Last-Modified` header, or without one
- **WHEN** the envelope is built
- **THEN** `meta.source.lastUpdated` is that date with basis `provider`, or the retrieval time with basis `retrieval`

### Requirement: Forest expansion payload

`forest-expansion` SHALL be built from the OWID charts `annual-forest-expansion` (`_1d_expansion`), `annual-afforestation` (`_1d_afforestation`) and `annual-deforestation` (`_1d_deforestation`), requested with `tab=chart` and an allowlist of countries, and SHALL return `unit: 'hectares per year'`, `periods`, `dataset`, `origin` and country `entities` with one array per measure.

#### Scenario: Periods, not years

- **WHEN** the endpoint is called with the fixtures
- **THEN** `periods` holds `1990-2000`, `2000-2010`, `2010-2015`, `2015-2020` and `2020-2025` with their start and end years, and no entity carries a year key

#### Scenario: Zero is not null

- **GIVEN** a country reporting expansion 0 in 2010
- **WHEN** the payload is built
- **THEN** its `expansion` holds `0` for `2010-2015`, and a blank value holds `null`

#### Scenario: Unknown period fails loudly

- **GIVEN** a response with the year 2025
- **WHEN** the payload is built
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Unit change

- **GIVEN** an indicator whose unit is not `hectares per year`
- **WHEN** the payload is built
- **THEN** a `ProviderDataError` is thrown

#### Scenario: No world total

- **WHEN** the payload is inspected
- **THEN** it has no `OWID_WRL` entity and no aggregate, because the OWID World row is the sum of the reporting countries

### Requirement: Forest expansion is registered on the OWID provider

`ForestExpansionService` SHALL register the category and the FAO FRA 2025 origin on the OWID provider status, and record the update only after a fresh result.

#### Scenario: One catalog entry for OWID

- **WHEN** the catalog is requested after the module registered
- **THEN** it has one `owid` provider whose categories include `reforestation` and whose origins include the FAO FRA 2025 origin for it

#### Scenario: Snapshot does not record an update

- **GIVEN** a stale snapshot served
- **WHEN** the endpoint is called
- **THEN** the provider update time is unchanged

### Requirement: Mangroves payload

`mangroves` SHALL serve the bundled `reforestation-mangroves.json`, never `502` and never `stale`: `startYear` 1985, `endYear`, `unit: 'square kilometres'`, `dataset` with its version, `origin` and `entities` (World first, then every country with data by name) with year-aligned `extent`, `gain` and `loss` arrays and a World-only `restoration` value or `null`.

#### Scenario: Shape

- **WHEN** the endpoint is called
- **THEN** World is first, arrays have two decimals and `restoration` holds `year`, `restorableHectares`, `restorablePercent` and `potentialScore`

#### Scenario: Bundled and fresh

- **WHEN** the endpoint is called with every provider down
- **THEN** it answers `200` without `stale`, with `meta.source.lastUpdated` the `retrieved` date of the file

#### Scenario: No restoration potential

- **GIVEN** a file whose World `restoration` is `null`
- **WHEN** the endpoint is called
- **THEN** it answers `200` with `restoration: null`

### Requirement: Mangrove years with an inconsistent split are nulled

An entity year whose `gain - loss` differs from the net change by more than 0.1 km2 SHALL have `gain` and `loss` `null`, and the net change SHALL stay derivable from the `extent` differences.

#### Scenario: Nulled year

- **GIVEN** an entity year with extent difference 10 and gain minus loss 108.44
- **WHEN** the file is read
- **THEN** its `gain` and `loss` are `null` and `extent` keeps its value

#### Scenario: Small difference kept

- **GIVEN** a year where `gain - loss` is 0.062 km2 away from the net change
- **WHEN** the file is read
- **THEN** `gain` and `loss` keep their values

### Requirement: Restoration payload

`restoration` SHALL return only bundled data, never `502` and never `stale`: the cited figures (FRA global expansion, deforestation and net loss per period; restoration documented, countries, pledged area, the largest country and the Bonn Challenge target; net carbon sink; regeneration potential; recovery; plantation share; tree count), each with its year or period and origin, and `treeCoverChange`.

#### Scenario: Bundled and fresh

- **WHEN** the endpoint is called with the providers down
- **THEN** it answers `200` without `stale`, with `meta.source.lastUpdated` the retrieval date of the generated file

#### Scenario: Pledges figures

- **WHEN** the pledges figure is read
- **THEN** it holds 252 million hectares documented, 149 countries, about 1,000 million hectares pledged, China 127.4 million hectares, the report date 29 October 2026 and no regional, marine or freshwater value

#### Scenario: Every figure has an origin

- **WHEN** the payload is validated
- **THEN** each cited figure has producer, title, URL, license, notice and citation

### Requirement: Potapov tree cover change in the payload

`treeCoverChange` SHALL hold, per country, `extent2000`, `gain`, `loss` and `net` in whole hectares, the global gain, loss and net, and `netGainCountries`: the number of countries with at least 100,000 ha of tree extent in 2000 and a positive net change.

#### Scenario: Net-gain count

- **WHEN** the payload is read
- **THEN** `netGainCountries` equals the number of countries with `extent2000 >= 100000` and `net > 0`

#### Scenario: Totals

- **WHEN** the global values are read
- **THEN** the gain is about 130.9 million hectares and the net is about -100.6 million hectares

### Requirement: Bundled files are validated at startup

The cited figures, Potapov and mangroves files SHALL be loaded and validated at startup, and a missing or malformed file SHALL stop the boot.

#### Scenario: Malformed file

- **GIVEN** a cited figures file without a citation
- **WHEN** the module boots
- **THEN** boot fails

#### Scenario: Valid country codes

- **GIVEN** a Potapov file, or a mangroves file, with a code outside the shared allowlist
- **WHEN** the module boots
- **THEN** boot fails

#### Scenario: Mangroves shape

- **GIVEN** a mangroves file whose arrays differ in length from the years, or with a non-finite number
- **WHEN** the module boots
- **THEN** boot fails

### Requirement: The Potapov dataset is generated by a repeatable script

`scripts/generate-reforestation-data.mjs` (`npm run data:reforestation -- --retrieved YYYY-MM-DD`) SHALL read GFW dataset `umd_adm0_net_tree_cover_change_from_height` `v202503` with the key in the `GFW_API_KEY` environment variable, run the pure transform and write `reforestation-potapov.json`.

#### Scenario: Reproducible output

- **GIVEN** the same query result twice
- **WHEN** the transform runs
- **THEN** the output is identical

#### Scenario: Missing key

- **GIVEN** no `GFW_API_KEY`
- **WHEN** the script runs
- **THEN** it exits with an error that says where to get a free key and writes nothing

#### Scenario: The key is never printed

- **WHEN** the script runs with a key, with success or failure
- **THEN** neither the output nor any error message contains the key

#### Scenario: Not an application variable

- **WHEN** `.env.example`, `AppConfigService` and the CI workflows are read
- **THEN** none mentions `GFW_API_KEY`

### Requirement: The transform validates the Potapov data

The transform SHALL fail when `net` differs from `gain - loss` by more than 0.5%, a number is not finite, the global gain is not within 2% of 130.9 million hectares, the global net is not below -100 million hectares and within 2% of -100.6, or `netGainCountries` is not the recorded 43.

#### Scenario: Inconsistent net

- **GIVEN** a country whose `net` is 10% away from `gain - loss`
- **WHEN** the transform runs
- **THEN** it throws

#### Scenario: Net-gain definition

- **GIVEN** a country with 90,000 ha of tree extent and a 5% net gain, and one with 200,000 ha and no net change
- **WHEN** the count is computed with `MIN_BASELINE_HA` 100000
- **THEN** neither is counted

#### Scenario: Count differs from the recorded one

- **GIVEN** a result where the count is 42
- **WHEN** the transform runs
- **THEN** it throws and names the count

### Requirement: The mangroves dataset is generated by a repeatable script

`scripts/generate-mangroves-data.mjs` (`npm run data:mangroves -- --retrieved YYYY-MM-DD`) SHALL read World and every country with data from the Mangrove Atlas API without a key, run the pure transform and write `reforestation-mangroves.json` with `retrieved` and `version`.

#### Scenario: Numeric ids, polite requests

- **WHEN** the generator reads a country
- **THEN** the request carries the numeric `id` of `/locations`, never the UUID, with at most 4 requests in flight and a retry on `429` and `5xx`

#### Scenario: Reproducible output

- **GIVEN** the same fixtures twice
- **WHEN** the transform runs
- **THEN** the output is identical

#### Scenario: Source identity

- **WHEN** `scripts/lib/mangroves-source.mjs` is read
- **THEN** it holds the base URL, version `v4.1.12`, Zenodo record 21346457, the DOI of the record page, CC BY 4.0, the citation and the credit

### Requirement: The mangroves transform validates the series

The transform SHALL fail when years are not unique, ascending and contiguous from 1985, the World extent is outside 100,000 to 200,000 km2, the sum of the country extents exceeds the World by more than 1% in any year, a number is not finite, gain or loss is negative or non-zero in 1985, or the net change differs from the extent difference by more than the tolerance.

#### Scenario: Wrong identifier detected

- **GIVEN** country extents whose sum is twice the World extent
- **WHEN** the transform runs
- **THEN** it throws

#### Scenario: Gap in the years

- **GIVEN** a series without the year 2001
- **WHEN** the transform runs
- **THEN** it throws

#### Scenario: Net change authoritative

- **GIVEN** a year whose net change is 5 km2 away from the extent difference
- **WHEN** the transform runs
- **THEN** it throws

### Requirement: Mangrove years with an inconsistent split are limited

The transform SHALL set `gain` and `loss` to `null` for an entity year whose `gain - loss` differs from the net change by more than 0.1 km2, and SHALL fail when an entity has more than 3 such years.

#### Scenario: Three years allowed

- **GIVEN** an entity with 3 such years
- **WHEN** the transform runs
- **THEN** those years have `null` gain and loss and the transform succeeds

#### Scenario: Four years fail

- **GIVEN** an entity with 4 such years
- **WHEN** the transform runs
- **THEN** it throws and names the entity

#### Scenario: Optional restoration

- **GIVEN** an empty World restoration answer
- **WHEN** the transform runs
- **THEN** `restoration` is `null`

### Requirement: A monthly check watches the Global Mangrove Watch version

`scripts/check-mangroves-source.mjs` and `.github/workflows/mangrove-data-check.yml` SHALL run monthly and on demand with `contents: read` and `issues: write`, never deploy or push, read the latest version of the GMW concept record from the Zenodo records API and open one issue, deduplicated by its exact title, when it differs from the recorded version.

#### Scenario: New version

- **GIVEN** a Zenodo latest version different from the recorded one and no open issue with the title
- **WHEN** the check runs
- **THEN** it opens one issue naming both versions

#### Scenario: Same version or existing issue

- **GIVEN** the same version, or an open issue with the exact title
- **WHEN** the check runs
- **THEN** no issue is opened

#### Scenario: Workflow permissions

- **WHEN** the workflow file is read
- **THEN** it has a monthly schedule, a manual trigger, `contents: read`, `issues: write` and no deploy or push step

### Requirement: Catalog entries

The module SHALL declare through `@DataSourceContributor()` the static datasets `reforestation-potapov`, `reforestation-mangroves` (one publication, the year 2026 in parentheses, `CC BY 4.0`) and `reforestation-cited-figures`, one publication per cited work with its year in parentheses and a `license` only where open, and SHALL register the category on the OWID and FAOSTAT statuses.

#### Scenario: Catalog

- **WHEN** `GET /api/v1/data-sources` is called
- **THEN** it lists `faostat` with `categories: ['reforestation']`, no Global Mangrove Watch provider and the three datasets

#### Scenario: Citation year

- **GIVEN** a cited work whose citation has no year in parentheses
- **WHEN** the module is constructed
- **THEN** construction throws

#### Scenario: Non-open works carry no license

- **WHEN** the publications of the cited figures dataset are read
- **THEN** only those with an open license have `license`

### Requirement: Configuration

`FAOSTAT_BULK_BASE_URL` and `FAOSTAT_CACHE_TTL_SECONDS` SHALL be validated, typed in `AppConfigService` and documented in `.env.example` and the README tables. No Global Mangrove Watch variable SHALL exist.

#### Scenario: Defaults and ranges

- **WHEN** the schema validates an empty environment
- **THEN** the base URL is the default of the design and the TTL is 604800 within 3600 to 2592000

#### Scenario: Environment documentation

- **WHEN** the env-docs test runs
- **THEN** both variables are in `.env.example` and both README tables and none starts with `GLOBAL_MANGROVE_WATCH`
