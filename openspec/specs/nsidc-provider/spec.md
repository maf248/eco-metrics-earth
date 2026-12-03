# nsidc-provider Specification

## Purpose

API client, parsers, catalog entry and health check for the NSIDC Sea Ice Index v4 daily extent and 1981-2010 climatology files (public domain).

## Requirements

### Requirement: An NSIDC client reads the Sea Ice Index daily and climatology CSVs

The API SHALL provide an `NsidcClient` (in `apps/api/src/modules/providers/nsidc/`) that fetches, through the shared `OutboundHttpClient` and with no key, these four files under `NSIDC_BASE_URL` (default `https://noaadata.apps.nsidc.org/NOAA/G02135`): `north/daily/data/N_seaice_extent_daily_v4.0.csv`, `south/daily/data/S_seaice_extent_daily_v4.0.csv`, `north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv` and `south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv`. The four requests SHALL run in parallel and SHALL fail as a whole: one failed or invalid file SHALL reject the assembly and no hemisphere SHALL be returned alone. The parsed result SHALL be cached for `NSIDC_CACHE_TTL_SECONDS` (default 21600, 3600 to 604800), the download time SHALL stay stable inside the cache window, and callers SHALL always receive a copy.

#### Scenario: Both hemispheres

- **GIVEN** the committed fixtures
- **WHEN** the client assembles the result
- **THEN** it holds the daily rows and the 366 climatology averages of the Arctic and of the Antarctic, and the climatology baseline 1981-2010

#### Scenario: Four requests

- **WHEN** the client assembles the result
- **THEN** the transport received exactly the four URLs above

#### Scenario: One failed file fails the whole

- **GIVEN** the southern climatology failing after the transport's retries
- **WHEN** the client assembles the result
- **THEN** it rejects with a `ProviderError`

#### Scenario: Cached between calls

- **GIVEN** two calls within the cache TTL
- **WHEN** the transport is counted
- **THEN** each file was requested once, and callers never share references with the cache

### Requirement: The NSIDC daily parser handles the file's quirks

`nsidc.parser.ts` SHALL be pure. The daily parser SHALL skip exactly two header lines and throw `ProviderDataError` when the first is not `Year, Month, Day, Extent, Missing, Source Data` (ignoring whitespace); SHALL split each data line at its first five commas only, so the last column, a quoted list of source files that contains commas, is never read; SHALL trim the padded cells, ignore blank lines and a trailing newline and accept CRLF; SHALL treat `-9999` as no observation; and SHALL throw `ProviderDataError` when a date is not a real calendar date, dates do not ascend or repeat, an extent is not a finite non-negative number, or no row remains. Gaps between dates (every other day before August 1987, the days between 1987-12-02 and 1988-01-13) SHALL be accepted and a `Missing` above zero SHALL NOT reject the row.

#### Scenario: Quoted source list with commas

- **GIVEN** the line `2026,    11,  29,      9.678,      0.000,"['/a/b.nc', '/a/c.nc', '/a/d.nc']"`
- **WHEN** it is parsed
- **THEN** the row is 2026-11-29 with extent 9.678

#### Scenario: Padded cells and every-other-day rows

- **GIVEN** the lines of 26, 28 and 30 October 1978
- **WHEN** they are parsed
- **THEN** three rows with extents 10.231, 10.420 and 10.557 are returned and the days between are absent

#### Scenario: Missing above zero

- **GIVEN** a row with `Missing` 0.140
- **WHEN** it is parsed
- **THEN** the row is kept with its extent

#### Scenario: Missing marker

- **GIVEN** a row with extent `-9999`
- **WHEN** it is parsed
- **THEN** the row is not returned

#### Scenario: Changed header

- **GIVEN** a first header line naming other columns
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Impossible or repeated date

- **GIVEN** a row dated 2026-02-30, or two rows with the same date
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

### Requirement: The NSIDC climatology parser checks the layout

The climatology parser SHALL throw `ProviderDataError` unless the first line matches `std Years = <start>-<end>` (its years are returned as the baseline), the second line is the column header starting with `DOY` and `Average Extent`, there are exactly 366 rows whose `DOY` runs from 1 to 366 in order, and every average is a finite positive number. Only the average SHALL be kept.

#### Scenario: Real layout

- **GIVEN** the committed Arctic climatology
- **WHEN** it is parsed
- **THEN** the baseline is 1981-2010 and there are 366 averages, the first 13.778

#### Scenario: A row is missing

- **GIVEN** a file with 365 rows
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: Another baseline line

- **GIVEN** a first line that is not `std Years = 1981-2010` in shape
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

### Requirement: NSIDC is declared once as a live data source

`NsidcStatus` SHALL declare the provider `nsidc` in the data sources catalog with the publisher `National Snow and Ice Data Center` (license `Public domain`, source URL `https://nsidc.org/data/g02135`), the categories that registered, `lastUpdated` the time of the latest fresh read (or of the application start) with basis `retrieval`, and one origin for the Sea Ice Index, Version 4 with its citation and DOI (copied from the NSIDC dataset page) and its license page.

#### Scenario: Catalog entry

- **WHEN** the catalog is requested after the glacier melting module registered
- **THEN** `nsidc` has `categories: ['glacier-melting']`, basis `retrieval` and an origin with a citation

### Requirement: NSIDC reachability is one dependency indicator

`NsidcHealthIndicator` SHALL check reachability with a `HEAD` request to `{NSIDC_BASE_URL}/north/daily/data/N_seaice_extent_daily_v4.0.csv` with a 3000 ms timeout and the API `User-Agent`, under the key `nsidc`.

#### Scenario: Reachable

- **GIVEN** the injected HTTP client answering 200
- **WHEN** the indicator checks
- **THEN** `nsidc` is `up`

#### Scenario: Unreachable

- **GIVEN** the request failing
- **WHEN** the indicator checks
- **THEN** `nsidc` is `down`
