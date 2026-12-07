# plastic-pollution-api Specification

## Purpose

Serve the `/plastic-pollution/` data from five independent read-only endpoints: plastics use, waste, leakage and the 2060 outlook from a bundled OECD dataset and cited figures, and plastic pollution by country (Cottom et al. 2020) live from OWID with a snapshot, each with its origin, plus the repeatable OECD generation script, its monthly dataflow check and the catalog entries.

## Requirements

### Requirement: Five section endpoints, each with its own envelope

The API SHALL provide a `PlasticPollutionModule` (in `apps/api/src/modules/plastic-pollution/`, imported by `AppModule`) with a controller under `/api/v1/plastic-pollution/` and five read-only `GET` endpoints that take no parameters: `plastics-use`, `waste`, `leakage`, `countries` and `outlook`. Each SHALL answer with its own `ApiResponse` envelope, `meta.source` and `meta.fetchedAt`, documented with `@ApiOkResponse`; `countries` SHALL also be documented with `@ApiBadGatewayResponse` and SHALL answer `502` with the constant provider-error body when OWID fails and no snapshot exists. One endpoint failing SHALL NOT affect the others. The four bundled endpoints SHALL never answer `502` and SHALL carry no `stale`.

#### Scenario: Bundled endpoints answer without a provider

- **WHEN** `plastics-use`, `waste`, `leakage` and `outlook` are requested with OWID failing
- **THEN** all four answer `200` with no `stale` field

#### Scenario: Countries without a snapshot answers 502

- **GIVEN** no stored snapshot and the OWID transport failing
- **WHEN** `countries` is requested
- **THEN** it answers `502` and the other four endpoints are unaffected

#### Scenario: No parameters

- **WHEN** any endpoint is requested with a query string
- **THEN** the query is ignored and the answer is the same

### Requirement: The OECD sections are served from the bundled dataset

`plastics-use`, `waste`, `leakage` and `outlook` SHALL serve slices of the committed file `plastic-pollution-oecd.json`, year-aligned (index `i` is the year `startYear + i`), in millions of tonnes, with no `null` (the series are dense). Their `meta.source` SHALL carry the provider (OECD), the license `CC BY 4.0` with its URL, the terms URL `https://www.oecd.org/termsandconditions` and `lastUpdated` `2024-07-26`; `meta.fetchedAt` SHALL be the retrieval date of the files. A missing or malformed file SHALL stop the boot. The payloads SHALL be:

- `plastics-use`: `startYear` 1990, `endYear` 2019, the world `use`, `primary` and `secondary` and the 13 applications (the total is the world `use`, not an application). No regional use is carried: the section has no region selector.
- `waste`: `startYear` 2000, `endYear` 2019 and, for World then the 15 regions, `recycled`, `incinerated`, `landfilled` and `mismanaged`, where `mismanaged` is the OECD's mismanaged plus littered waste. No total is carried.
- `leakage`: `startYear` 2000, `endYear` 2019 and, for World then the 15 regions, `toWater`, `toOcean`, `riversStock` and `oceanStock`; `environment` with the year 2019 and, for World then the 15 regions, the `macro` and `micro` leakage to the environment; and the cited figures `garbagePatch` and `floatingPlastic` (see below).
- `outlook`: `startYear` 2019, `endYear` 2060 and the three scenarios `baseline`, `regional-action` and `global-ambition` in that order, each with `waste`, `leakage`, `leakageMacro`, `leakageMicro`, `oceanStock` and `use`.

Region names and scenario names SHALL come from developer constants, never from the file. The World series of every by-region measure SHALL be the sum of the 15 regions.

#### Scenario: Plastics use

- **WHEN** `plastics-use` is requested
- **THEN** it answers `200` with `startYear` 1990, `endYear` 2019 and 30 values in every array
- **AND** the 2019 world `use` rounds to 459.7, `primary` to 430.6 and `secondary` to 29.1
- **AND** packaging is the largest application with 142.6 in 2019

#### Scenario: Waste fates

- **WHEN** `waste` is requested
- **THEN** it answers `200` with `startYear` 2000, `endYear` 2019 and 20 values per fate
- **AND** the four world fates of 2019 round to 32.8 (recycled), 67.3 (incinerated), 173.8 (landfilled) and 79.3 (mismanaged) and add up to 353.3
- **AND** `regions[0].id` is `world` and 15 regions follow

#### Scenario: Leakage chain

- **WHEN** `leakage` is requested
- **THEN** the 2019 world `toWater` rounds to 6.1 and `toOcean` to 1.7, `riversStock` to 109.4 and `oceanStock` to 30.4
- **AND** the 2019 world `macro` plus `micro` rounds to 22.1 (19.4 plus 2.7)

#### Scenario: The leakage measures are consistent

- **WHEN** the committed file is checked in a unit test
- **THEN** for World and for every region, `macro + micro` of 2019 equals the Baseline 2019 leakage of the outlook within 0.01 Mt, and the funnel values of 2019 (waste total, mismanaged, `macro`, `toWater`, `toOcean`) decrease in that order
- **AND** no series of the payload is the OECD's historical `PL_MLW`

#### Scenario: Outlook

- **WHEN** `outlook` is requested
- **THEN** it answers `200` with 42 values per array and the scenarios in the order above
- **AND** the 2060 `leakage` of the three scenarios rounds to 44.2, 20.1 and 6.4
- **AND** the 2060 `waste` rounds to 1014.1, 836.7 and 679.5 and the 2060 `oceanStock` to 145.0, 123.2 and 103.2
- **AND** the 2019 value of every scenario's `waste` equals 353.3 within 0.1

#### Scenario: Missing file stops the boot

- **GIVEN** the data file removed
- **WHEN** the module is created
- **THEN** it throws and the application does not start

### Requirement: Cited figures are bundled, validated and served with their origin

The module SHALL read `plastic-pollution-cited-figures.json`, a hand-maintained file that holds: the Great Pacific Garbage Patch figures of Lebreton et al. 2018 (a mass of at least 79,000 tonnes with the range 45,000 to 129,000, an area of 1.6 million km2, at least 46% of the mass in fishing nets, microplastics 94% of the pieces and 8% of the mass, the years 2015 to 2016), the floating plastic mass of Kaandorp et al. 2023 (about 3.2 million tonnes in 2020) and the open burning share of Cottom et al. 2024 (57%). Each figure SHALL carry its own origin (producer, citation with DOI and license URL). A missing file or a figure that is not a finite number in its documented range SHALL stop the boot. `leakage` SHALL serve `garbagePatch` and `floatingPlastic`; `countries` SHALL serve `openBurningShare`.

#### Scenario: Garbage patch figures

- **WHEN** `leakage` is requested
- **THEN** `garbagePatch` has the mass 79,000, the range 45,000 to 129,000, the area 1,600,000, the fishing net share 0.46, the microplastic shares 0.94 (pieces) and 0.08 (mass) and an origin whose citation names Lebreton and 2018

#### Scenario: Floating plastic only in the leakage payload

- **WHEN** `leakage` is requested
- **THEN** `floatingPlastic` has the mass 3,200,000 tonnes, the year 2020 and an origin whose citation names Kaandorp and 2023

#### Scenario: Malformed cited figure stops the boot

- **GIVEN** a cited share outside 0 to 1
- **WHEN** the module is created
- **THEN** it throws naming the figure

### Requirement: The OECD dataset is generated by a repeatable script

`npm run data:plastic-pollution -- --retrieved YYYY-MM-DD` SHALL download the six OECD dataflows (`DSD_PU@DF_PU`, `DSD_PW@DF_PW`, `DSD_PL@DF_PL`, `DSD_PU_P@DF_PU_P`, `DSD_PW_P@DF_PW_P`, `DSD_PL_P@DF_PL_P`, version `1.0`, from the OECD SDMX API, no key) and write the data file. The same input SHALL give the same bytes. The output SHALL record the SHA-256 of the sorted data lines and the `last-modified` of each flow. The pure transform SHALL be unit-tested and SHALL fail, naming the dataflow, region or year, when: a flow's header is not the expected one; a required measure or code is missing; a region is not one of the 15; a value is not a finite number; a series is not contiguous over its expected years; the regional sums differ from the OECD's own `W` row by more than 0.5% in any year where both exist; the waste fates do not add up to the OECD total within 0.01 Mt; or a flow has no rows. The script SHALL retry a `429` or `5xx` answer and fail on any other error.

#### Scenario: Reproducible output

- **GIVEN** unchanged source files
- **WHEN** the transform runs twice on them with the same date
- **THEN** both runs produce identical output

#### Scenario: Regions that do not add up

- **GIVEN** a projections `W` row whose 2060 value is changed by 10%
- **WHEN** the transform runs
- **THEN** it throws naming the flow and 2060

#### Scenario: Unknown region

- **GIVEN** a row whose region is not one of the 15
- **WHEN** the transform runs
- **THEN** it throws naming the region

#### Scenario: Changed header

- **GIVEN** a flow whose header lost a column
- **WHEN** the transform runs
- **THEN** it throws naming the flow

#### Scenario: Littered waste is folded into mismanaged

- **GIVEN** a region whose 2019 `MIS` is 10 and `LIT` is 1
- **WHEN** the transform runs
- **THEN** its `mismanaged` of 2019 is 11

### Requirement: Countries are read live from OWID with a snapshot

`GET /api/v1/plastic-pollution/countries` SHALL return Cottom et al.'s 2020 plastic pollution through `OwidClient`: for World and every allowlisted country, `total` (tonnes), `perCapita` (kg per person) and `wastePerCapita` (kg per person), each `null` when blank, with `year` 2020, `unit`, `perCapitaUnit`, `dataset`, the Cottom et al. `origin` and `openBurningShare`. The service SHALL request the charts `plastic-pollution` (column `plas_em`, tab `chart`) and `plastic-waste-vs-pollution` (columns `plas_em_per_cap` and `pwg_per_cap`, tab `chart`) with the explicit country allowlist, SHALL keep only allowlisted codes and World whatever the chart returns, and SHALL throw `ProviderDataError` when a unit is not tonnes or kg per person, a row's year is not 2020, World has no total, or fewer than 150 countries have a total. It SHALL register the category and the origin on `OwidProviderStatus`, record the update after each fresh result (never after a snapshot) and resolve through `ProviderSnapshotService` with the fixed key `plastic-pollution-countries`, so a provider failure serves the stored last good payload with `meta.stale: true`.

#### Scenario: Healthy provider

- **GIVEN** the committed fixtures of the two charts and the indicator metadata
- **WHEN** the endpoint is requested
- **THEN** it answers `200` with `year` 2020 and `meta.stale: false`
- **AND** the India total rounds to 9.28 million tonnes and the World total to 52.1 million tonnes
- **AND** `openBurningShare` is 0.57

#### Scenario: Entities outside the allowlist are dropped

- **GIVEN** a fixture that also holds a continent and an income group
- **WHEN** the endpoint is requested
- **THEN** neither is in `entities`

#### Scenario: Blank values stay null

- **GIVEN** a country with a blank per person value
- **WHEN** the endpoint is requested
- **THEN** its `perCapita` is `null`, never zero

#### Scenario: Changed unit is a provider failure

- **GIVEN** the metadata of the total reporting a different unit
- **WHEN** the endpoint is requested without a snapshot
- **THEN** it answers `502`

#### Scenario: Stale snapshot

- **GIVEN** a snapshot stored for `plastic-pollution-countries` and the OWID transport failing
- **WHEN** the endpoint is requested
- **THEN** it answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`

### Requirement: The monthly check reports changes of the OECD dataflows

A scheduled workflow (`.github/workflows/plastic-pollution-data-check.yml`, monthly and manual, `contents: read` and `issues: write` only) SHALL run `scripts/check-plastic-pollution-source.mjs`, which compares the OECD dataflows with the recorded identity and the committed file and reports a finding when: a used dataflow is missing from the agency's dataflow list or has a newer version than the recorded one; a downloaded flow's header differs from the recorded one; the SHA-256 of a flow's sorted data lines differs from the recorded one; its `last-modified` is later than the recorded one (compared as dates); or the agency's list holds a plastics-family dataflow (an id with a `PL`, `PU`, `PW` or `PLC` segment) that is neither used nor on a known-ignored list (the 2019 snapshots and the greenhouse gas lifecycle flows). With findings the workflow SHALL open one issue (deduplicated by its exact title) with the findings and the update steps. It SHALL never push or deploy. A network or HTTP failure SHALL exit non-zero instead of reporting a finding.

#### Scenario: Data changed

- **GIVEN** a flow whose data differs from the recorded hash
- **WHEN** the check runs
- **THEN** it reports a finding that names the flow and `changed=true` is set

#### Scenario: New plastics dataflow

- **GIVEN** the agency's list holds `DSD_PW_X@DF_PW_X`, which is neither used nor known-ignored
- **WHEN** the check runs
- **THEN** it reports a finding that names the new dataflow, while `DSD_PL_2019@DF_PL_2019` and the other known-ignored flows are not reported

#### Scenario: New version

- **GIVEN** a dataflow list with version `1.1` of `DSD_PW@DF_PW`
- **WHEN** the check runs
- **THEN** it reports a finding that names the flow and both versions

#### Scenario: Nothing changed

- **WHEN** the flows match the recorded identity
- **THEN** there are no findings and no issue is opened

#### Scenario: Server error

- **GIVEN** a flow answering `503` on every attempt
- **WHEN** the check runs
- **THEN** it exits non-zero and reports no finding

### Requirement: The catalog lists the plastic pollution sources

`GET /api/v1/data-sources` SHALL list: under Our World in Data, the category `plastic-pollution` and the origin Cottom et al. 2024 with its citation and license; a static dataset `plastic-pollution-oecd` (OECD, the two publications, `publishedYear` 2022, 15 entries, `CC BY 4.0`); and the publications `plastic-pollution-great-pacific-garbage-patch` (Lebreton et al., 2018) and `plastic-pollution-floating-plastic` (Kaandorp et al., 2023), each with its citation (with the year in parentheses), URL and license. The dependencies health body SHALL be unchanged: the module adds no provider indicator.

#### Scenario: Catalog

- **WHEN** the catalog is requested
- **THEN** the OWID entry covers `plastic-pollution` with the Cottom origin, and the three static entries are present with `CC BY 4.0`

#### Scenario: Dependencies are unchanged

- **WHEN** `GET /api/v1/health/dependencies` is requested
- **THEN** the body lists the same provider keys as before this change

### Requirement: Fixture-based tests with zero network calls

API tests SHALL use fixtures captured once from the exact OWID URLs the service reads, never inside a test, with the transport stubbed through `OUTBOUND_FETCH` and a stub `SnapshotStore`, and SHALL make no network or GCP call. Tests of the OECD transform and of the monthly check SHALL use trimmed CSV and dataflow list fixtures committed under `apps/api/__tests__/fixtures/`, and the committed bundled files SHALL be read from disk.

#### Scenario: No network

- **WHEN** the plastic pollution API tests run offline
- **THEN** they pass
