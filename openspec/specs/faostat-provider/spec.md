# faostat-provider Specification

## Purpose

The FAOSTAT provider of the API: reads the FAOSTAT bulk land use download, validates it, keys it by FAO area code, reports its health and attributes FAO under its terms, including the no-endorsement disclaimer.

## Requirements

### Requirement: A FAOSTAT client downloads the Land Use bulk file

`FaostatClient` (in `apps/api/src/modules/providers/faostat/`) SHALL download `{FAOSTAT_BULK_BASE_URL}/Inputs_LandUse_E_All_Data_(Normalized).zip` through `OutboundHttpClient.getBytes`, which keeps the retries, timeout and `User-Agent` of the other providers and returns the body and the `Last-Modified` header.

#### Scenario: Request URL

- **WHEN** the client fetches
- **THEN** the URL is `{FAOSTAT_BULK_BASE_URL}/Inputs_LandUse_E_All_Data_(Normalized).zip` with no query string

#### Scenario: Download too large

- **GIVEN** a response larger than 10 MB
- **WHEN** the client fetches
- **THEN** a `ProviderDataError` is thrown

### Requirement: The zip is read as a stream with bounded memory

The client SHALL read the zip with the pinned `fflate` streaming unzip, decode the CSV as latin-1 chunk by chunk and parse only the lines of the items `Planted Forest`, `Naturally regenerating forest` and `Forest land`, so memory stays bounded.

#### Scenario: Only the wanted rows are kept

- **GIVEN** the committed trimmed zip fixture with rows of other items
- **WHEN** the client parses it
- **THEN** only rows of the three items with Element `Area` are returned

#### Scenario: Other inner files are ignored

- **GIVEN** a zip that holds the two expected files and three more
- **WHEN** the client parses it
- **THEN** the extra files are ignored and the rows are returned

#### Scenario: Unexpected zip content

- **GIVEN** a zip without the normalized CSV or without `Inputs_LandUse_E_AreaCodes.csv`
- **WHEN** the client parses it
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Inflated size limit

- **GIVEN** a CSV that inflates past 120 MB
- **WHEN** the client parses it
- **THEN** a `ProviderDataError` is thrown

### Requirement: The parsed file is cached

The parsed result SHALL be cached for `FAOSTAT_CACHE_TTL_SECONDS` (default 604800, 3600 to 2592000) and callers SHALL always receive a copy.

#### Scenario: Cached between calls

- **GIVEN** two calls within the cache TTL
- **WHEN** the transport is counted
- **THEN** it was called once, and callers never share references with the cache

### Requirement: Areas are identified by FAO area code

`faostat.constants.ts` SHALL map the FAO area codes of the current countries to ISO 3166-1 alpha-3 (World, `5000`, to `OWID_WRL`) and every other area SHALL be dropped. The M49 column SHALL NOT be used as the key.

#### Scenario: China

- **GIVEN** rows for area codes 351 (`China`) and 41 (`China, mainland`)
- **WHEN** they are parsed
- **THEN** 351 gives `CHN` and 41 is dropped

#### Scenario: Aggregates and former states

- **GIVEN** rows for `Africa`, `Low income`, `Sudan (former)` and `USSR`
- **WHEN** they are parsed
- **THEN** all are dropped

#### Scenario: Map consistency

- **WHEN** the unit test checks the map
- **THEN** every value is in `listCountryEntityCodes()` and `ISO3_TO_ISO2`, and no value repeats

### Requirement: The parser rejects a changed layout

`faostat.parser.ts` SHALL be pure and SHALL throw `ProviderDataError` on an unexpected header, a unit other than `1000 ha` for a used row, a non-finite value, a repeated (area, item, year), a missing World or one with fewer than 30 years, or fewer than 100 countries with data.

#### Scenario: Changed header

- **GIVEN** a CSV whose header names another column
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Unit change

- **GIVEN** a used row in `ha`
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Repeated row

- **GIVEN** two rows for the same area, item and year
- **WHEN** they are parsed
- **THEN** a `ProviderDataError` is thrown

### Requirement: The parser checks the World totals only

The parser SHALL throw when the World planted plus naturally regenerating area differs from the World forest land by more than 1% in any year, and SHALL NOT apply that check to countries.

#### Scenario: World does not add up

- **GIVEN** a World year where planted plus natural is 5% away from forest land
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Countries may not add up

- **GIVEN** a country whose components differ from its forest land by 4%
- **WHEN** it is parsed
- **THEN** it is kept

### Requirement: FAOSTAT is declared once as a live data source

`FaostatStatus` SHALL declare the provider `faostat` with the FAOSTAT publisher (license `CC BY 4.0` under the FAO Statistical Database terms), the registered categories, `lastUpdated` with its basis, and one origin with the FAOSTAT citation and the no-endorsement, no-promotion disclaimer.

#### Scenario: Catalog entry

- **WHEN** the catalog is requested after the reforestation module registered
- **THEN** `faostat` has `categories: ['reforestation']` and an origin with the license URL and the disclaimer

#### Scenario: No category registered

- **GIVEN** no module registered a category
- **WHEN** the contribution is built
- **THEN** it is empty

### Requirement: FAOSTAT reachability is one dependency indicator

`FaostatHealthIndicator` SHALL check reachability with a `HEAD` request to the zip URL, 3000 ms timeout and the API `User-Agent`, under the key `faostat`.

#### Scenario: Reachable

- **GIVEN** the injected HTTP client answering 200
- **WHEN** the indicator checks
- **THEN** `faostat` is `up`

#### Scenario: Unreachable

- **GIVEN** the request failing
- **WHEN** the indicator checks
- **THEN** `faostat` is `down`
