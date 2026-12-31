# wildfires-api Specification

## Purpose

The wildfire endpoints: burned area by country, the current year week by week, burned land cover and CO2 emissions, produced by GWIS and read through OWID, one endpoint and one failure domain per section.

## Requirements

### Requirement: Burned area endpoint

The system SHALL expose `GET /api/v1/wildfires/burned-area`, without parameters, answering an `ApiResponse` with the area burned (whole hectares) and the share of land burned (%, 2 decimals) per year, from 2012 to the last complete year, for World first and then every country by name. A missing value SHALL be `null`, never zero.

#### Scenario: Successful response

- **GIVEN** OWID answers with valid charts
- **WHEN** the endpoint is requested
- **THEN** the response is `200`, `data.startYear` is 2012 and `data.entities[0].code` is `OWID_WRL`
- **AND** every `area` and `share` array has `endYear - startYear + 1` items

#### Scenario: Regions are left out

- **GIVEN** the charts include continents and the European Union
- **WHEN** the payload is built
- **THEN** only World and countries are in `data.entities`

#### Scenario: Missing value

- **GIVEN** a country with a blank share in 2015
- **WHEN** the payload is built
- **THEN** that item is `null`, while a reported `0` stays `0`

### Requirement: An incomplete year is never served as a full year

The burned area, land cover and emissions endpoints SHALL end at the last complete year: the latest year with a World value that is earlier than the UTC year in which the provider last updated the indicator. When the two burned area indicators give different years, the earlier one SHALL be used.

#### Scenario: Year in progress

- **GIVEN** World values up to 2026 and an indicator updated on 2026-12-11
- **WHEN** the payload is built
- **THEN** `data.endYear` is 2025 and no array holds a 2026 value

#### Scenario: The year closes without a code change

- **GIVEN** the same chart with an indicator updated on 2027-01-30
- **WHEN** the payload is built
- **THEN** `data.endYear` is 2026

### Requirement: Year to date endpoint

The system SHALL expose `GET /api/v1/wildfires/year-to-date` with the cumulative burned area by week (1 to 52, whole hectares) of World and every country: the latest year with World values (`current`), the year before (`previous`), and the lowest and highest value of the years before `current` at each week (`low`, `high`). It SHALL carry the years compared and `lastWeek`, the last week with a World value.

#### Scenario: Successful response

- **GIVEN** yearly columns from 2012 to 2026, with 2026 up to week 49
- **WHEN** the endpoint is requested
- **THEN** `data.year` is 2026, `data.previousYear` is 2025, `data.firstYear` is 2012 and `data.lastWeek` is 49
- **AND** every array has 52 items and `current` is `null` after week 49

#### Scenario: A 53rd week

- **GIVEN** a column with a value for week 53
- **WHEN** the payload is built
- **THEN** that week is left out and `data.lastWeek` is 52

#### Scenario: A new year appears

- **GIVEN** the chart adds a 2027 column with values for week 1 and 2
- **WHEN** the payload is built
- **THEN** `data.year` is 2027, `data.lastWeek` is 2 and 2026 is part of the range

#### Scenario: The new column is still empty

- **GIVEN** a 2027 column with no World value
- **WHEN** the payload is built
- **THEN** `data.year` is 2026

### Requirement: Land cover endpoint

The system SHALL expose `GET /api/v1/wildfires/land-cover` with the area burned per year from 2002 to the last complete year, for World only, in savannas, shrublands and grasslands, forests, croplands and other land, in whole hectares.

#### Scenario: Successful response

- **WHEN** the endpoint is requested
- **THEN** the response is `200` with five year-aligned arrays starting in 2002 and no country data

### Requirement: Emissions endpoint

The system SHALL expose `GET /api/v1/wildfires/emissions` with the CO2 released by wildfires per year, in whole tonnes, from 2003 to the last complete year, for World first and then every country by name.

#### Scenario: Successful response

- **WHEN** the endpoint is requested
- **THEN** the response is `200` with `data.startYear` 2003 and World as the first entity

### Requirement: Payloads are checked before being served

Each wildfire endpoint SHALL reject provider content it cannot trust: a missing chart column, a unit other than the expected one (hectares, % or tonnes), or no World values. It SHALL treat the case as a provider failure.

#### Scenario: Unit changed

- **GIVEN** the area indicator reports `km²`
- **WHEN** the endpoint is requested and no snapshot exists
- **THEN** the response is `502`

#### Scenario: Column renamed

- **GIVEN** the land cover chart no longer has a `forest` column
- **WHEN** the endpoint is requested and no snapshot exists
- **THEN** the response is `502`

### Requirement: Wildfire sections fail independently

Each wildfire endpoint SHALL answer from its own snapshot, or with `502` when it has none, without affecting the other three.

#### Scenario: One chart fails

- **GIVEN** only the weekly chart fails and there is no snapshot
- **WHEN** the four endpoints are requested
- **THEN** `year-to-date` answers `502` and the other three answer `200`

#### Scenario: Snapshot available

- **GIVEN** the emissions chart fails and a snapshot exists
- **WHEN** `emissions` is requested
- **THEN** the response is `200` with `meta.stale: true` and the date of the snapshot

### Requirement: Wildfire sources are credited

Each payload SHALL carry the origin of its data: the Global Wildfire Information System with its CC BY 4.0 license and URL and, for the share of land, also FAO. The data sources catalog SHALL list both origins under Our World in Data.

#### Scenario: Origins in the payload and the catalog

- **WHEN** `burned-area` and `GET /api/v1/data-sources` are requested
- **THEN** both name GWIS and FAO with their licenses
- **AND** the catalog still has a single Our World in Data entry
