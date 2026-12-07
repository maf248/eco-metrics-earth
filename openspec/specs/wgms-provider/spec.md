# wgms-provider Specification

## Purpose

Read the WGMS reference glacier mass balance CSV through a cached client with a strict parser, declare WGMS once as a live data source, and report its reachability as one dependency indicator.

## Requirements

### Requirement: A WGMS client reads the reference glacier mass balance CSV

The API SHALL provide a `WgmsClient` (in `apps/api/src/modules/providers/wgms/`) that fetches `{WGMS_BASE_URL}/mb_ref.csv` (default base `https://wgms.ch/data/faq`) through the shared `OutboundHttpClient` and returns one row per year. The request SHALL NOT carry the `db` query parameter of the link on the WGMS website: the server answers identically with and without it, so there is no database version to configure. The parsed result SHALL be cached for `WGMS_CACHE_TTL_SECONDS` (default 604800, 3600 to 2592000), the download time SHALL stay stable inside the cache window, and callers SHALL always receive a copy.

#### Scenario: Rows

- **GIVEN** the committed fixture
- **WHEN** the client parses it
- **THEN** there are 76 rows, 1950 to 2025, each with the glacier count, the annual value and the cumulative value as integers

#### Scenario: Request URL

- **WHEN** the client fetches
- **THEN** the URL is `{WGMS_BASE_URL}/mb_ref.csv` with no query string

#### Scenario: Cached between calls

- **GIVEN** two calls within the cache TTL
- **WHEN** the transport is counted
- **THEN** it was called once, and callers never share references with the cache

### Requirement: The WGMS parser rejects a changed layout

`wgms.parser.ts` SHALL be pure and SHALL throw `ProviderDataError` when: the header is not exactly `Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970`; a cell is not an integer; years are not unique, ascending and contiguous; the file does not reach back to 1970; the cumulative value of 1970 is not 0; the cumulative value of any later year differs from the previous one plus the annual value by more than 2 mm; or a glacier count is not positive.

#### Scenario: Changed header

- **GIVEN** a file whose header names another column
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Gap in the years

- **GIVEN** a file without the row of 1999
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Cumulative that does not add up

- **GIVEN** a row whose cumulative value is 50 mm away from the previous one plus its annual value
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: 1970 is the reference

- **GIVEN** a file whose 1970 cumulative value is 5
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

### Requirement: WGMS is declared once as a live data source

`WgmsStatus` SHALL declare the provider `wgms` in the data sources catalog with the WGMS publisher (`World Glacier Monitoring Service`, license `Open access with citation, CC BY 4.0 per the WGMS data policy`, source URL `https://wgms.ch/`), the categories that registered, `lastUpdated` the time of the latest fresh read (or of the application start) with basis `retrieval`, and one origin that carries the notice and the citation of the Fluctuations of Glaciers database version (`doi:10.5904/wgms-fog-2026-02-10`), with the license `Open access with citation, CC BY 4.0 per the WGMS data policy` and its URL `https://wgms.ch/data_policy/`.

#### Scenario: Catalog entry

- **WHEN** the catalog is requested after the glacier melting module registered
- **THEN** `wgms` has `categories: ['glacier-melting']`, basis `retrieval` and an origin whose citation contains the FoG DOI

#### Scenario: No category registered

- **GIVEN** no module registered a category
- **WHEN** the contribution is built
- **THEN** it is empty

### Requirement: WGMS reachability is one dependency indicator

`WgmsHealthIndicator` SHALL check reachability with a `HEAD` request to `{WGMS_BASE_URL}/mb_ref.csv` with a 3000 ms timeout and the API `User-Agent`, under the key `wgms`.

#### Scenario: Reachable

- **GIVEN** the injected HTTP client answering 200
- **WHEN** the indicator checks
- **THEN** `wgms` is `up`

#### Scenario: Unreachable

- **GIVEN** the request failing
- **WHEN** the indicator checks
- **THEN** `wgms` is `down`
