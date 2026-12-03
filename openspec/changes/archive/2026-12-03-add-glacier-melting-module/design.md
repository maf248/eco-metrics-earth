# Design

Read first: `AGENTS.md` ("Multi-provider categories use sectioned pages", "Provider snapshots",
"E2E never reaches live providers", Known Constraints), `docs/design-system.md` ("Multi-provider
pages and overlay charts", "Degraded provider states", Chart rules), and the archived changes
`2026-11-25-add-ocean-health-module` (multi-provider page, overlay chart, key figures) and
`2026-11-30-add-air-quality-module` (static datasets, generator).

## Context

Every source was checked at its origin on 2 December 2026. The code-relevant facts were
re-verified while writing this change (marked "verified").

| Data                                                              | Source                                                                                                                          | Access                                                                                                            | Rights                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Global and regional glacier mass change, calendar years 2000-2023 | GlaMBIE, WGMS and ESA (The GlaMBIE Team 2025, Nature, doi:10.1038/s41586-024-08545-z), dataset DOI 10.5904/wgms-glambie-2024-07 | Zip (770 KB), files `glambie_results_20240716/calendar_years/0_global.csv` and 19 `<n>_<region>.csv`; **bundled** | Open access with citation, CC BY 4.0 per the WGMS data policy |
| Mean annual mass balance of reference glaciers, 1950-2025         | WGMS reference glaciers, FoG database 2026-02-10 (doi:10.5904/wgms-fog-2026-02-10)                                              | `https://wgms.ch/data/faq/mb_ref.csv` (76 rows); **live**                                                         | Open access with citation, CC BY 4.0 per the WGMS data policy |
| Daily Arctic and Antarctic sea ice extent, 1978-yesterday         | NSIDC Sea Ice Index v4 (G02135)                                                                                                 | Four CSVs under `https://noaadata.apps.nsidc.org/NOAA/G02135/` (1.9 MB each daily); **live**                      | Public domain (NASA / NOAA), no key                           |

Facts verified on 2 December 2026:

- GlaMBIE: the 19 regional files have 24 rows (2000-2023) each and their `combined_gt` adds up to
  the global `combined_gt` of every year (difference below 0.001 Gt). The global total is
  -6,542.47 Gt; Alaska alone is -1,473.86 Gt.
- WGMS `mb_ref.csv`: columns `Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970`. The
  cumulative column is 0 in 1970 and every later row equals the previous one plus the annual value
  within 1 mm, so **the cumulative since 1970 adds the annual values of 1971 onward** (1970's own
  annual value, -287 mm, is not in it). 2025: -28,109 mm w.e. with 59 glaciers.
- NSIDC daily files: sorted, no duplicate date, first row 1978-10-26 (every other day until
  1987-08-20, then daily), **one gap**, 1987-12-02 to 1988-01-13, last row 1 December 2026. The
  Antarctic file has two rows with `Missing` above zero. The daily files have two header lines;
  the last column is a quoted list that contains commas. The climatology files have a first line
  `std Years = 1981-2010`, a column header and 366 rows (`DOY` 001 to 366).
- September mean of the daily Arctic extent: 7.051 million km2 (1979, 15 values) and 4.810
  (2026, 30 values), the figures the monthly file gives, so the monthly file is not needed. The
  mean of the first 10 Septembers (1979-1988) is 7.21 and of the latest 10 (2017-2026) 4.61, a
  change of -36.1%.

## Decisions

### 1. Two static endpoints, two live ones, four sections

| Endpoint (`/api/v1/glacier-melting/...`) | Section             | Provider | Kind                                                |
| ---------------------------------------- | ------------------- | -------- | --------------------------------------------------- |
| `global-mass-change`                     | Global glacier loss | GlaMBIE  | static (bundled), no `502`                          |
| `regions`                                | Glacier regions     | GlaMBIE  | static (bundled), no `502`                          |
| `reference-glaciers`                     | Long record         | WGMS     | live, snapshot `glacier-melting-reference-glaciers` |
| `sea-ice`                                | Sea ice             | NSIDC    | live, snapshot `glacier-melting-sea-ice`            |

The unit of resilience is the section, as on the ocean health page: one envelope, `meta.source`,
snapshot (live only) and `502` per endpoint, one `ProviderPageState` per section, registered with
`defineSectionedProviderCategoryPage`. The two GlaMBIE sections read two slices of one bundled
file; they are separate endpoints so each page section has its own state and the wire contract
follows the ocean health and air quality precedent. The static endpoints never answer `502` and
carry no `stale`.

### 2. GlaMBIE is bundled, with a generator

GlaMBIE 1.0.0 is a released dataset that "will not be updated", so it is committed like What a
Waste and the AQLI files, not fetched. `scripts/generate-glacier-melting-data.mjs`
(`npm run data:glacier-melting -- <folder> --retrieved YYYY-MM-DD`) reads a local copy of the
`calendar_years` folder and writes `apps/api/src/modules/glacier-melting/data/glacier-melting-glambie.json`.
Its pure transform lives in `scripts/lib/glacier-melting-transform.mjs` (with a `.d.mts`) and is
unit-tested; the source identity (DOI, release date 2024-07-16, file names) is in
`scripts/lib/glacier-melting-source.mjs`. The same input gives the same bytes.

The transform fails the run when: the global or a regional file is missing; a file does not have
exactly the 24 rows of the calendar years 2000-2023 (`start_dates` `2000.0` to `2023.0`,
`end_dates` one year later); a number is not finite; the region column does not match the file
name; or the regional `combined_gt` do not add up to the global one within 0.01 Gt in any year.
It does **not** include regional errors (the page shows the global uncertainty only; summing
errors across regions or years is not statistics the page can defend, and the cumulative columns
therefore show no uncertainty).

The 19 region numbers and human-readable names are a constant in the API
(`glacier-melting.constants.ts`): 1 Alaska, 2 Western Canada and USA, 3 Arctic Canada North,
4 Arctic Canada South, 5 Greenland periphery, 6 Iceland, 7 Svalbard, 8 Scandinavia, 9 Russian
Arctic, 10 North Asia, 11 Central Europe, 12 Caucasus and Middle East, 13 Central Asia, 14 South
Asia West, 15 South Asia East, 16 Low latitudes, 17 Southern Andes, 18 New Zealand,
19 Antarctic and subantarctic. The generator maps file names to them and fails on an unknown file.

### 3. Payloads

All year-aligned arrays have index `i` for the year `startYear + i`.

| Endpoint             | Content                                                                                                                                                                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `global-mass-change` | `startYear` 2000, `endYear` 2023, `dataset` (title and citation), `gt` (2 decimals) and `gtError` (2 decimals) in gigatonnes, `mwe` (3 decimals) in metres of water equivalent                                                                                                                                                      |
| `regions`            | `startYear`, `endYear`, `dataset`, `regions`: `{ id, number, name, gt[], mwe[] }` in number order                                                                                                                                                                                                                                   |
| `reference-glaciers` | `startYear` 1970, `endYear` (latest year of the file), `referenceYear` 1970, `count[]`, `annual[]` and `cumulative[]` (whole mm w.e.), `origin`                                                                                                                                                                                     |
| `sea-ice`            | `unit`, `baseline` (1981-2010), `startYear`, `endYear`, `latestDate`, `hemispheres`: `arctic` then `antarctic`, each with `years` (366-slot daily arrays), `climatology` (366 slots), `latest`, `record`, `recent` (last 90 days), `annual` (minimum and maximum of each complete year), `september` (monthly means), plus `origin` |

Notes:

- **Derived values are not in the payload.** Cumulative sums, sea level equivalents, regional
  totals, ice thickness, percent changes and the acceleration are pure functions in the web
  (`lib/glacierMeltingKeyFigures.ts`, `lib/glacierRegions.ts`, `lib/seaIce.ts`), like the air
  quality figures. The shared package exports the two constants they need:
  `GLACIER_GT_PER_MM_SEA_LEVEL = 362` and `ICE_TO_WATER_RATIO = 0.9`.
- **Sea ice daily shape.** Same calendar-day alignment as the ocean health daily chart: 366
  slots per year, the index is the day of the year in a leap year, 29 February is `null` in
  common years, and `null` also marks a day without an observation (the every-other-day years,
  the 1987-1988 gap, days after the last row). The API never interpolates. Values keep the
  source's 3 decimals (million km2). NSIDC's `DOY` is the plain day of the year (verified at implementation against the files):
  `DOY` 60 is 29 February in a leap year and 1 March in any other year. The API aligns the average to
  the calendar-day slots from that, so common years see no one-day shift.
- **Complete years.** `annual` covers years that are complete: the year has an observation in
  each of its 12 months **and** the year is before the year of the latest observation, or the
  latest observation is 31 December. So 1978 (starts 26 October) and the current year are never in
  it, 1979 is the first, and `annual.endYear` is the last complete year (2025 on 2 December 2026).
  The minimum and maximum are of the daily values of the year.
- **September mean.** `september.mean` is the mean of the daily extents of September, `null`
  unless the month is complete (the series has an observation after 30 September of that year)
  and has at least 14 daily values (the every-other-day years have 15). It is independent of year
  completeness, so September 2026 exists while 2026 is not a complete year.
- **Record.** `record` is the day with the **lowest** extent of the hemisphere's series (a tie
  names the most recent date); its year is the second highlighted line of the overlay chart.
- **Size.** About 49 years x 366 slots x 2 hemispheres of 3-decimal numbers, roughly 250 kB raw,
  comparable to the ocean daily payload and well under the 2 MB Next fetch cache limit.

### 4. WGMS reads the bare file URL (the `?db=` parameter is not needed)

The link on the WGMS page is `https://wgms.ch/data/faq/mb_ref.csv?db=2026-02-10`, and the
parameter changes with every database version. **Verified:** the server returns the same bytes
(same `ETag` and `Last-Modified`, 24 February 2026) with and without the parameter, so it is a
cache buster, not a selector. Decision: the API requests `{WGMS_BASE_URL}/mb_ref.csv`
(`WGMS_BASE_URL` default `https://wgms.ch/data/faq`) with **no** version parameter, so there is
nothing to update each year and the file is always the latest published one. Resilience is the
usual one: the parser checks the structure (below), a failed or changed file serves the stored
snapshot, and the dependency check (`HEAD` of the same URL) reports a moved file.

Alternatives considered:

- _A constant or environment variable for the database version._ Rejected: a yearly manual edit
  whose failure is silent (the old version keeps answering and the page looks fine).
- _Scraping the link from `https://wgms.ch/global-glacier-state/`._ Rejected: an extra request, an
  HTML parser tied to a page layout the site does not control, and it solves a problem that does
  not exist, because the bare URL works.
- _Storing the file in the repo like GlaMBIE._ Rejected: the series gains a year each February;
  the user decided it is live.

Risks and mitigations are in the Risks section. The FoG version DOI in the citation is a
constant (`doi:10.5904/wgms-fog-2026-02-10`), reviewed when the page shows a year past 2025; the
CSV carries no version of its own and the `OutboundHttpClient` returns the body only, so
`Last-Modified` is not available: the status class uses the `retrieval` basis, like NOAA LSA.

### 5. WGMS parser and payload rules

`wgms.parser.ts` is pure and throws `ProviderDataError` unless: the header is exactly
`Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970`; every cell is an integer; years are
unique, ascending and contiguous; the file reaches back to 1970 or earlier; the 1970 cumulative
value is 0; for every year after 1970 the cumulative value differs from the previous one plus
the annual value by at most 2 mm; and counts are positive. The builder drops the years before
1970 (WGMS warns that values before 1960 need caution, and 1950 has 5 glaciers against about 60
now; 1970 is also where the cumulative column starts) and keeps 1970 itself with cumulative 0.

### 6. NSIDC parser and quirks

`nsidc.parser.ts` (pure) has two entry points, one for the daily file and one for the climatology:

- Daily: exactly two header lines are skipped and the first is validated against `Year, Month, Day, Extent, Missing, Source Data`
  (whitespace-insensitive). Each data line is split at **its first five commas only** (the last
  column is a quoted list with commas and is never read). Cells are trimmed (the file pads them
  with spaces). Blank lines and a trailing newline are ignored, CRLF is accepted. The date must be
  a real calendar date, dates must ascend with no duplicate, `Extent` must be a finite number, and
  `-9999` (NSIDC's missing marker) is a missing observation. The `Missing` column is parsed and
  ignored (two Antarctic rows are above zero in the real file and the extent is still the value
  NSIDC publishes). Gaps are allowed (every other day, the 1987-1988 gap); an empty result is an
  error.
- Climatology: the first line must match `std Years = <start>-<end>` and yields the baseline
  (1981-2010), the second line is the column header (`DOY`, `Average Extent`, ...), there are
  exactly 366 rows with `DOY` 1 to 366 in order, and only the average is kept.

`nsidc-client.service.ts` reads the four files (two daily, two climatology) with the shared
`OutboundHttpClient`, in parallel, caches the parsed result for `NSIDC_CACHE_TTL_SECONDS` and
returns a copy. **All four or nothing:** one failed file is a provider error for the section, so
a hemisphere is never served alone. The `retrievedAt` of the download is stable inside the cache
window (as `NoaaLsaClient`), so the snapshot is not rewritten on every request.

### 7. Provider constants, publishers and catalog entries

- `WGMS_PUBLISHER`: provider "World Glacier Monitoring Service", license "Open access with citation, CC BY 4.0 per the WGMS data policy", source
  URL `https://wgms.ch/`. `WGMS_ORIGIN` carries the citation of the FoG database version, the
  notice (WGMS and/or the original investigators acknowledged) and the license URL
  `https://wgms.ch/data_policy/`. `NSIDC_PUBLISHER`: provider "National Snow and Ice Data Center", license
  "Public domain", source URL `https://nsidc.org/data/g02135`; `NSIDC_ORIGIN` carries the Sea Ice
  Index v4 citation (Fetterer et al., updated daily) and the DOI **to be copied from the NSIDC
  dataset page at implementation**.
- GlaMBIE is a static dataset in the catalog (`kind: 'dataset'`), one entry
  `glacier-melting-glambie`, publication with the citation GlaMBIE asks for and the paper's,
  `publishedYear` 2024, `entryCount` the number of regions (19), and the `license`
  `{ name: "Open access with citation, CC BY 4.0 per the WGMS data policy", url: "https://wgms.ch/data_policy/" }`. **Evidence (verified 2 December 2026):** the WGMS
  data policy page says "WGMS data are open access under the requirement of correct citation (see
  database version), which corresponds to a CC BY 4.0 license by Creative Commons" and requires
  acknowledging WGMS and/or the original investigators; GlaMBIE is published by WGMS under the
  same wording. The full citation and DOI stay next to the data. The JSON-LD license is the policy
  URL (the name is not a Creative Commons name, so `licenseUrl` yields none and the declared URL
  is used).
- The two live providers are `@DataSourceContributor()` status classes registering the category
  and the origin (`wgms`, `nsidc` catalog ids), `lastUpdatedBasis: 'retrieval'`.
- New publishers live in `common/publishers/publishers.ts` (the single definition of a name and
  license). The web mirrors only the provider _names_ for the `502` fallback, as it does today.

### 8. Health indicators

`WgmsHealthIndicator` (`wgms`, `HEAD {WGMS_BASE_URL}/mb_ref.csv`) and `NsidcHealthIndicator`
(`nsidc`, `HEAD` of the northern daily CSV), both 3000 ms timeout and the API `User-Agent`, are
added to `DependenciesHealthController`: seven providers, Terminus-native body unchanged.
**Verified:** both servers answer `HEAD` with `200`. Liveness is untouched.

### 9. The page

Order: intro, key figures, four sections. Every section is a card with its own `<h2>` and its own
provider state (`GlacierSection`, like `OceanSection`): a stale notice sits under its heading, an
outage replaces its body, a failed read renders nothing.

**Intro sentence.** Built from the payloads, never hard-coded:
"Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice
is 36% smaller than in 1979-1988." Each clause needs its own payload; with one section missing the
sentence keeps only the other clause (as its own sentence); with neither it is not rendered.
Rules, in pure functions: the glacier clause rounds the total to two significant figures
(6,542 becomes 6,500) and says "from {startYear} to {endYear}" (both from the payload: the data ends in 2023, so "since 2000" would overclaim); the sea ice clause uses **the same derived value
as key figure 3** (one pure function feeds both), as "N% smaller than in {first window}" for a loss
and "N% larger" for a gain, with the whole percent. **Wording choice:** the comparison is a
10-September average against a 10-September average, so "since 1979" would claim a
single-year start and "a third" no longer fits (-36%); naming the window, "than in 1979-1988"
(taken from the payload), is the most accurate wording and still reads naturally. "Since the
1980s" was rejected because the window is 1979-1988 and the decade label would be hard-coded.

**Key figures** (a panel of three, in this order, numbers only; each derived from its own section
payload; a section without a payload contributes no figure; none when none): each has a label,
a value, one or two short lines (period, secondary numbers), a method line and its source, the
format of `OceanKeyFigures`.

1. _Ice thickness lost by reference glaciers since 1970_: **31 m** of ice. Lines: "28 m of water
   equivalent, 1970-2025, average of the WGMS reference glaciers (59 in 2025)"; "The most
   negative year on record was 2023 (-1.2 m w.e.)". Method: annual mass balance added from 1971;
   ice thickness is the water equivalent divided by 0.9 (ice is 0.9 times as dense as water).
   Source: WGMS. The ice thickness is `cumulative at endYear / 1000 / 0.9`, the record year is the
   year of the minimum `annual`, both from the WGMS payload.
2. _Ice lost by the world's glaciers, 2000-2023_: **6,542 Gt**. Lines: "equal to 18 mm of sea
   level rise (362 Gt is 1 mm)"; "231 Gt a year in 2000-2011 and 314 Gt a year in 2012-2023". The
   two half-period means are the mean annual loss of the first and the second half of the period
   (12 years each: the dataset is frozen at 24 years); the
   percentage is not stated (the two numbers are enough). Method: sum of the annual calendar-year
   estimates; sea level equivalent is the mass divided by 362 Gt per mm. Source: GlaMBIE via WGMS.
3. _Arctic summer sea ice compared with 1979-1988_: **-36%** (U+2212, whole percent, signed).
   Lines: "September average extent, 7.21 million km2 in 1979-1988 and 4.61 in 2017-2026". Method:
   "the average of the September extents of the first 10 and of the latest 10 complete
   Septembers of the record". Source: NSIDC. The windows are the first and the last
   `SEA_ICE_COMPARISON_WINDOW_YEARS` (a named constant, 10) non-null `september.mean` values of
   the Arctic; the copy never hard-codes a year. With fewer than 2 x 10 non-null Septembers (the
   windows would overlap or be short) the figure and the intro clause are left out. This honours
   the design-system rule ("a change over a record compares averages, not single observations"):
   each end averages ten monthly means, so one unusual September cannot drive it. The percent
   change is computed from the unrounded window means.

The numbers on 2 December 2026 are the ones above; they are what the tests pin with fixtures,
never constants in the copy.

**Section 1, Global glacier loss.** First chart of the page, not deferred. Vertical bars of the
annual `gt` (negative, downward from a zero baseline, one categorical color) with a `MeasureToggle`
"By year / Cumulative": the cumulative view is an area of the running sum, drawn by a different
series type, so the chart remounts through `ChartPanel`'s `chartKey` (as the ocean depth toggle).
The tooltip shows the year, Gt, the uncertainty with its confidence level, m w.e., and the sea level equivalent in mm (annual or
cumulative per the toggle). Under the chart a `YearDataTable`: year, mass change (Gt), uncertainty
(+/- Gt, header and tooltip name its confidence level), thickness (m w.e.), cumulative mass (Gt), cumulative sea level (mm); `wide`. It always
shows the by-year columns and the cumulative ones (the toggle changes the chart; the table is
complete), a deliberate exception to "tables follow the toggle" recorded in the design system:
the cumulative columns are the sea level answer and cost one table. Caveat sentence: the uncertainty column
is the one the dataset gives for that year; its confidence level is not defined in the dataset
info files, so it is taken from the Nature paper or the GlaMBIE documentation at implementation
and always named (never labelled just "error"); the uncertainty of a sum is not the sum of the
uncertainties, so no cumulative error is shown.

**Section 2, Glacier regions.** `RenderWhenVisible` chart. A sorted horizontal bar chart of the
19 regions (`LazyBarEChart`), largest loss first, with a `MeasureToggle` "Thickness (m w.e.) / Mass
(Gt)": thickness is the sum of the 24 annual `mwe`, mass the sum of the annual `gt`. The bars draw
the loss as a positive length (the value is negated), the title says "lost", and the tooltip and
the table print the signed value. The order changes with the toggle (the largest by thickness is
Central Europe, by mass Alaska). The ranking table (`YearDataTable` is not suited: it is a
ranking) is an HTML table in the existing ranking pattern with both columns sortable (`SortHeader`),
default sort by the selected measure, rank column and a note that the ranks follow the sort measure. A
note says that regions 5 and 19 are the glaciers around the Greenland and Antarctic ice sheets, not
the ice sheets. A caveat: thickness divides by each region's own glacier area, so a small region can
top it while a large one tops mass; that is why both are shown.

**Section 3, Long record (WGMS).** `RenderWhenVisible` line chart of `cumulative` (m w.e.,
`mm / 1000`, axis includes zero, labelled zero line), tooltip with the annual and cumulative m
w.e., the ice thickness equivalent and the number of glaciers. Axis in m w.e., the unit WGMS
publishes; the sentence above the chart gives the conversion ("28 m of water equivalent is about 31
m of ice"), and the key figure leads with ice because that is what a reader pictures. A sentence
says the record starts in 1970 because the series rests on few glaciers before that and the number of
reference glaciers grew from 35 (1970) to about 60, so early years are less representative, and
that WGMS averages per glacier region (one averaged value for each of the 19 mountain regions, so well-observed regions do not dominate), so each region counts equally. `YearDataTable`: year, annual (mm w.e.), cumulative (m w.e.),
cumulative ice thickness (m), glaciers.

**Section 4, Sea ice.** One card, one provider state, one shared `MeasureToggle` "Hemisphere:
Arctic / Antarctic" (component state, nothing fetched) that drives both charts and both tables.
(a) The overlay chart is the ocean daily SST chart's pattern with the sea ice data: earlier years
muted, silent and without symbols, the latest year and the record-low year highlighted (one
line named for both roles when they coincide), the 1981-2010 average dashed, legend and axis
tooltip listing only those; a sentence under the chart says what the grey lines are. The value axis
**starts at zero** (an extent is a magnitude, and a data-following axis would exaggerate a
a large shrinkage); muted lines are drawn with `connectNulls` so the every-other-day years
read as lines (a muted line is context; its gaps are in the table and never in the highlighted
years, which are daily), and the highlighted lines never connect over a gap. The remount key
includes the hemisphere. A date-keyed `RowDataTable` of the last 90 days (date, extent, average,
difference) with the note "Showing the most recent 90 days". (b) A line chart of the annual
minimum and maximum (two series, first two palette slots, `RenderWhenVisible`), the zero baseline,
since 1979 to the last complete year, with a `YearDataTable` (year, minimum, maximum, September
average). A sentence names the last complete year and says the current year is left out until it
is complete: "{year} is not complete yet (data to {date}) and is not shown here", with both from
the payload. The toggle's loading skeleton and both charts hold their height.

The hemisphere toggle is the only client state of the section; the first hemisphere is Arctic.

**Provider freshness.** `sea-ice` uses the daily thresholds (`silentDays: 2, noticeDays: 30`) like the
Copernicus section; WGMS uses the defaults; the static sections are always fresh.

**Sitemap data date.** `lastModified` of the page is the latest of the sections' dates:
`dataDate` of the sea ice section is the payload's `latestDate`, of the WGMS section
`{endYear}-12-31`, the static ones use `meta.source.lastUpdated` (2024-07-16). So the sitemap date
is the last sea ice observation, never the request time.

**One `Dataset` JSON-LD**, built from the sections that are shown (`buildMultiProviderDatasetJsonLd`):
`temporalCoverage` the span from the earliest start to the latest end of the shown sections, a
`variableMeasured` per shown section (glacier mass change, cumulative mass balance of reference
glaciers, sea ice extent), and `isBasedOn` the providers and origins present (WGMS, GlaMBIE, NSIDC)
each with its license URL. An unavailable or failed section contributes nothing; with none, no
`Dataset`.

### 10. Mobile and performance

The first chart (section 1) is not deferred; sections 2 to 4 charts (four of them) render when
they scroll into view (`RenderWhenVisible`, same-height skeleton in the HTML). Charts load lazily
through `LazyEChart` / `LazyBarEChart`; the key figures, tables and notes are server-rendered
text. The overlay chart has 49 lines but muted lines carry no symbols and no animation, as on
the ocean page. Skeleton blocks (`CATEGORY_SKELETONS['glacier-melting']`) repeat the layout down to
the first chart: intro, three figures, the section 1 card with toggle, chart and table.

### 11. E2E

Two new fixture routes on the existing fixture server: `/wgms/mb_ref.csv` and
`/nsidc/north|south/daily/data/...` (four files). Committed trimmed captures with a README of
URL, date and hand edits (as `fixtures/noaa-lsa/`): the WGMS file in full (1,482 bytes), the NSIDC
daily files trimmed to a few years chosen to exercise the quirks (the first rows with the
quoted source list, the every-other-day years, the 1987-1988 gap, a row with `Missing` above
zero, the latest year) and the two climatology files in full. The API is started with
`WGMS_BASE_URL` and `NSIDC_BASE_URL` pointing at the fixture server (`api-env.ts`,
`run-dev-servers.ts`); the bundled GlaMBIE file needs no fixture. `HEAD` answers like `GET`.

## Alternatives considered

- **One endpoint with all four datasets.** Rejected: one failure would take the whole page down;
  the sectioned pattern exists to avoid it.
- **Fetching GlaMBIE at runtime.** Rejected: it is a frozen release, 770 KB zipped, and the user
  decided it is static.
- **Monthly NSIDC file for September.** Rejected: the daily file gives the same numbers and
  one fewer request, provider and fixture.
- **Percentiles and standard deviation of the climatology.** Rejected: the overlay uses the
  average only; the bands would add series and tokens for no key figure.
- **First against last single September (1979 vs 2026, -32%).** Rejected: the year-to-year
  variability is large (the 2012 September was 3.57 million km2, 49% below 1979), so two single
  years depend on where they fall. Ten-September windows are used instead.
- **A world glacier map.** Out of scope (Non-Goals).

## Risks

- **WGMS moves or renames `mb_ref.csv`.** The bare URL is not documented as stable. Mitigation:
  strict parser, snapshot fallback, a `HEAD` indicator and the once-per-6-hours provider fallback
  report to Sentry; the page degrades to the stored copy and then to the unavailable state for
  that section only.
- **WGMS cumulative semantics.** Anyone reading "since 1970" would add 1970's own value. The
  copy and the table say "from 1971 on, relative to 1970"; the parser rejects a file where the
  identity does not hold.
- **Citation of a database version that ages.** The FoG version DOI is a constant; when WGMS
  publishes the next version the citation lags until reviewed. Documented in
  `docs/data-sources/glacier-melting.md` with the date it was last verified.
- **Few glaciers early in the record.** The caveat is in the section; the figure names its period.
- **NSIDC load time.** Four 1.9 MB downloads must finish inside the 7 s load budget of the
  snapshot policy. Parallel requests and the in-memory cache make the common case a cache hit;
  a slow load becomes a provider failure and the snapshot is served. To be measured against the
  real provider at implementation; if it does not fit, the fallback is a larger snapshot-friendly
  cache TTL, not a lighter page.
- **NSIDC layout changes.** The parser refuses unknown headers, a missing climatology or a
  non-366-row file (provider error, snapshot served).
- **Interpolated look of muted lines.** `connectNulls` bridges the 1987-1988 gap and the
  every-other-day years on muted context lines; the highlighted lines and every table show the
  gaps as gaps. Stated in the sentence under the chart.
- **Climatology leap-day alignment.** Resolved at implementation: `DOY` is the plain day of the year, so there is no one-day shift for common years (see Decision 3).
- **Window choice.** The 10-September windows were chosen for stability; the figure moves a
  little each year as the latest window slides (hence derived, never pinned in copy).
- **License terms.** Re-checked against `https://wgms.ch/data_policy/` whenever the citation DOI is reviewed (the
  same review as the FoG version).
- **Description length.** The requested description was 172 characters; the user kept the
  151-character version, so the 110-160 rule is unchanged (see `page-metadata` delta).
