# ocean-health-page Specification

## Purpose

The `/ocean-health/` page: key figures, five independently degrading sections with charts and data tables, attribution, SEO and structured data.

## Requirements

### Requirement: The page loads its five sections in parallel, server-side

`/ocean-health/` SHALL be registered in `CATEGORY_PAGES` through `defineSectionedProviderCategoryPage` with five sections (`sst`, `anomaly`, `heat`, `seaLevel`, `ph`), each read from its BFF endpoint with a runtime shape guard.

#### Scenario: Provider names per section

- **WHEN** the registry entry is inspected
- **THEN** the sections declare `Copernicus Climate Pulse`, `Our World in Data`, `Our World in Data`, `NOAA Laboratory for Satellite Altimetry` and `Our World in Data`

#### Scenario: Complete HTML on a direct visit

- **GIVEN** `/ocean-health/` is generated
- **WHEN** it is requested without executing JavaScript
- **THEN** the `<h1>`, the intro, the key figures, every section heading, the data tables and the Dataset JSON-LD are present outside any hidden element, with no `loading.tsx` or `<Suspense>` around the data

#### Scenario: Section order

- **WHEN** the page content is read in source order
- **THEN** intro, key figures, daily chart, annual anomaly, ocean heat content, sea level and ocean pH appear in that order

#### Scenario: Toggles do not fetch

- **WHEN** the user changes the region or depth toggle
- **THEN** no network request is made

#### Scenario: Shape guards reject malformed payloads

- **GIVEN** a payload whose `years` entries do not have 366 slots
- **WHEN** the web reads it
- **THEN** the read fails like any other shape mismatch (retry past the Data Cache, then throw)

### Requirement: Key figures state the latest daily value

The first figure of the key figures panel SHALL state, as server-rendered text from the Copernicus payload, the latest daily SST, its anomaly against the 1991–2020 average, its date and the `60°S–60°N` coverage, flagging a preliminary value, and on a second line the highest daily value of the series with its date.

#### Scenario: Latest value

- **GIVEN** `latest = { date: '2026-11-22', sst: 20.875, anomaly: 0.758, status: 'final' }`
- **WHEN** the key figures render
- **THEN** the figure shows 20.88 °C, `+0.76 °C` against the 1991–2020 average, 22 Nov 2026 (UTC, in `<time dateTime>`) and `60°S–60°N`
- **AND** no "preliminary" text appears and the copy never says "today"

#### Scenario: Preliminary value is flagged

- **GIVEN** `latest.status` is `preliminary`
- **WHEN** the key figures render
- **THEN** the figure contains "preliminary"

#### Scenario: Negative anomaly uses the real minus sign

- **GIVEN** `latest.anomaly = -0.154`
- **WHEN** the key figures render
- **THEN** the figure shows `−0.15 °C` with U+2212

#### Scenario: Daily record line

- **GIVEN** `record = { date: '2026-08-24', sst: 21.109 }` and a series starting in 1979
- **WHEN** the key figures render
- **THEN** the figure's second line names the daily record since 1979, 21.11 °C on 24 Aug 2026, and no gap to the record is shown

#### Scenario: Latest is the record

- **GIVEN** `latest` and `record` are the same row
- **WHEN** the key figures render
- **THEN** the second line says the latest value is the daily record since the first year

### Requirement: Daily SST chart overlays every year since the first

The first chart SHALL draw one line per year of the Copernicus payload on a calendar-day axis (labelled by month), with earlier years muted, the current and record years highlighted, and the 1991-2020 climatology as a dashed reference curve.

#### Scenario: One line per year

- **GIVEN** a payload with 47 years
- **WHEN** the option is built
- **THEN** it has 47 year series plus the climatology, and the non-highlighted years are `silent`, carry the muted flag and are absent from the legend and tooltip

#### Scenario: Current year ends at the latest date

- **GIVEN** the latest year has values only until 22 November
- **WHEN** the option is built
- **THEN** that year's line stops there (later slots are `null`, gaps never zeros)

#### Scenario: Record year is the current year

- **GIVEN** `record.date` falls in the year of `latest.date`
- **WHEN** the option is built
- **THEN** one highlighted year series exists, and its legend and tooltip entry says it is both the current and the record year

#### Scenario: Record year is an earlier year

- **GIVEN** `record.date` falls in another year
- **WHEN** the option is built
- **THEN** two highlighted series exist with different palette positions

#### Scenario: Legend, tooltip and explanation

- **WHEN** the chart renders
- **THEN** the legend lists only the highlighted series and the climatology labelled `1991–2020 average`, the axis tooltip lists the highlighted series, and a sentence under the chart explains that each grey line is one earlier year

#### Scenario: Option names no color

- **WHEN** the builder output is scanned
- **THEN** it contains no color string; the grey comes from the theme adapter's muted role

#### Scenario: Leap day

- **GIVEN** a leap-year entry
- **WHEN** the tooltip is read for the 29 February slot
- **THEN** it shows 29 Feb for that year and "No data" for years without that day

#### Scenario: First chart and mobile

- **WHEN** the page renders at 360 px
- **THEN** this chart is not deferred, sets its own `aria.label.description` and does not overflow horizontally

### Requirement: Annual SST anomaly with uncertainty band and region toggle

A section SHALL draw the annual sea surface temperature anomaly relative to the pre-industrial average as a line with a 95% uncertainty band and a labelled zero line, with a `MeasureToggle` (legend "Region") for World, Northern Hemisphere and Southern Hemisphere.

#### Scenario: Default region

- **WHEN** the section renders
- **THEN** World is selected and the chart title names World, the baseline from the payload and the unit

#### Scenario: Switching region

- **WHEN** the user selects Southern Hemisphere
- **THEN** the chart, the table and a hidden live-region announcement show that region

#### Scenario: Band follows missing bounds

- **GIVEN** a year without bounds
- **WHEN** the option is built
- **THEN** the band has a gap there

### Requirement: Ocean heat content with a depth toggle and every source overlaid

A section SHALL draw one line per source for the selected depth on a shared year axis with a legend, with a `MeasureToggle` (legend "Depth") for 0–700 m (default) and 0–2000 m.

#### Scenario: Four sources at 700 m, three at 2000 m

- **WHEN** each depth is selected
- **THEN** the chart has four, then three, line series named after their sources, with a stable palette position per source

#### Scenario: Different spans

- **GIVEN** a source with values only to 2015
- **WHEN** the chart is drawn
- **THEN** its line stops there and the table shows an em dash afterwards

#### Scenario: Copy

- **WHEN** the section renders
- **THEN** it states the unit (10²² joules), that each source covers a different period and uses its own reference period (compare shape and trend, not level), and names the groups

### Requirement: Global mean sea level per satellite mission

A section SHALL draw one line per mission, each with its own palette color, a legend and a time axis, with the trend, the rise between the averages of the first and the last complete years and the data end date shown as text. A year SHALL be complete when it has at least one observation of any mission in each of its 12 months, and its average SHALL be the mean of its 12 monthly means.

#### Scenario: One line per mission

- **GIVEN** five missions in the payload
- **WHEN** the option is built
- **THEN** it has five line series with distinct palette positions, and no zero line is drawn

#### Scenario: End date comes from the data

- **GIVEN** `endDate` is `2025-02-15`
- **WHEN** the section renders
- **THEN** the note names February 2025 and says the file is not current
- **AND** a payload ending in another month changes the text accordingly

#### Scenario: Trend is shown

- **WHEN** the section renders
- **THEN** the trend value, its unit and its note are visible as text next to the chart

#### Scenario: Rise over the record

- **GIVEN** 1993 is the first complete year, with an average of −19.26 mm, and 2024 the last one, with 81.89 mm, and the record also covers part of 1992 and of 2025
- **WHEN** the section renders
- **THEN** under the trend it says that from the 1993 average to the 2024 average, the first and last complete years of the record, the global mean sea level rose 101 mm, about 10 cm

#### Scenario: A single odd observation does not set the rise

- **GIVEN** the first or the latest observation of the record is an outlier in an incomplete year
- **WHEN** the rise is derived
- **THEN** it does not change

#### Scenario: Fewer than two complete years

- **GIVEN** the record has no complete year, or only one
- **WHEN** the section renders
- **THEN** no rise sentence is shown and the trend, the chart and the end note are

### Requirement: Ocean pH at Hawaii with an explanatory note

A section SHALL draw the monthly pH measurements as markers with the rolling yearly average as a line over them, and a short note on why the Hawaii station is the reference record for open-ocean acidification.

#### Scenario: Markers and rolling line

- **WHEN** the option is built
- **THEN** the monthly series has symbols and no connecting line, the rolling average is a line drawn after it, and the value axis follows the data

#### Scenario: Blank rolling average in the first year

- **GIVEN** `yearlyAverage` is `null` for the first year
- **WHEN** the chart is drawn
- **THEN** the line starts where values begin

#### Scenario: Note content

- **WHEN** the section renders
- **THEN** the note says it is an open-ocean station far from coasts, measured since October 1988, where falling pH shows the ocean absorbing atmospheric CO2, and that it is one site, not a global average (static copy reviewed against the HOT documentation)

### Requirement: Every chart has a data table disclosure

Under every chart a collapsed `DataTableDisclosure` SHALL give its text equivalent, using `YearDataTable` for year-keyed data and a new generic `RowDataTable` for date-keyed data.

#### Scenario: Every chart has one

- **WHEN** the page is rendered
- **THEN** there are five "View data table" disclosures, each with a distinct accessible description and a keyboard-focusable scroll region, server-rendered for the default selection

#### Scenario: Daily table is bounded

- **GIVEN** a payload whose `recent` holds 90 rows
- **WHEN** the daily section renders
- **THEN** its table has 90 body rows, newest first (Date, SST, Anomaly, 1991–2020 average, Status), and a note "Showing the most recent 90 days"

#### Scenario: Table follows the toggle

- **WHEN** the user selects the 0–2000 m depth
- **THEN** the table's columns are the three 0–2000 m sources

#### Scenario: Sea level and pH tables

- **WHEN** those sections render
- **THEN** the sea level table lists one row per year with one column per mission (the yearly average of its observations, an em dash where the mission did not observe) and the pH table every monthly row (Date, Monthly, Yearly average), newest first
- **AND** the sea level caption says a year a mission only partly covered averages the observations it has

#### Scenario: Null is an em dash

- **GIVEN** a `null` rolling average
- **WHEN** the pH table renders
- **THEN** the cell shows an em dash

### Requirement: Each section degrades independently

Each section SHALL render through `ProviderBackedContent` under its own heading, so a provider outage shows the stale notice or the unavailable state for that section only. A section whose read fails for any other reason SHALL be hidden entirely (see `category-page-registry`).

#### Scenario: One provider unavailable

- **GIVEN** the NOAA LSA read resolves `provider-unavailable` and the others resolve data
- **WHEN** the page renders
- **THEN** the sea level section shows the unavailable state naming NOAA Laboratory for Satellite Altimetry under its heading
- **AND** the other sections and the key figures render normally and the page does not throw

#### Scenario: Copernicus unavailable

- **GIVEN** the Copernicus read resolves `provider-unavailable`
- **WHEN** the page renders
- **THEN** the daily chart's slot shows one unavailable state and no daily chart section is rendered
- **AND** the key figures panel shows the other five figures and the other four sections render

#### Scenario: Stale section

- **GIVEN** the OWID anomaly payload is stale and 14 days old
- **WHEN** the page renders
- **THEN** the stale notice appears above that section only

#### Scenario: Copernicus freshness override

- **GIVEN** a stale Copernicus payload 3 days old
- **WHEN** the page renders
- **THEN** the stale notice appears once above the daily chart (silent threshold of 2 days), and the SST figure still names its own date

#### Scenario: Our own BFF failing still throws

- **GIVEN** every section read fails for a reason other than a provider outage
- **WHEN** the page loads
- **THEN** the error propagates as in every other category

#### Scenario: One section read fails

- **GIVEN** the sea level read rejects for a reason other than a provider outage and the others resolve data
- **WHEN** the page renders
- **THEN** no sea level section (heading or content) and neither of the two sea level key figures is rendered
- **AND** the other sections and figures render normally and the page does not throw

#### Scenario: Healthy providers show no degraded UI

- **WHEN** the page renders with all payloads fresh
- **THEN** no `stale-data-notice` and no `data-unavailable` element exists

### Requirement: Each chart credits its sources next to it

Under each chart the "Data:" line SHALL name the publisher, its license and update date through `DataAttribution` and, through `OriginCredit`, the producer credit each license asks for, every string coming from the API payload.

#### Scenario: Credit per section

- **WHEN** each section renders
- **THEN** its attribution shows:
  - daily chart: Copernicus Climate Pulse with the C3S/ECMWF notice and disclaimer;
  - annual anomaly: Our World in Data as processor and the Met Office HadSST notice;
  - heat content: NOAA NCEI and the US EPA, with IAP, MRI/JMA and CSIRO named;
  - sea level: NOAA Laboratory for Satellite Altimetry and its verbatim acknowledgment;
  - pH: Our World in Data as processor and the Hawaii Ocean Time-series (SOEST, University of Hawaii)

#### Scenario: Credits come from the payload

- **GIVEN** a payload whose origin notice is changed
- **WHEN** the section renders
- **THEN** the changed text is shown with no component edit

#### Scenario: Links

- **WHEN** an attribution renders
- **THEN** publisher, producer and license names are external links with the shared link style, and an "All data sources" link goes to `/data-sources/`

### Requirement: Page metadata is unique and indexable

The page SHALL have a unique title, meta description, canonical URL with a trailing slash and Open Graph and Twitter fields, built through the existing category metadata path.

#### Scenario: Metadata values

- **WHEN** `generateMetadata` runs for `ocean-health`
- **THEN** the title is "Ocean Temperature, Sea Level & pH Data", the description is "Ocean health data: daily sea surface temperature and its record, ocean heat content, sea level and ocean pH. Data from Copernicus, NOAA and Our World in Data." (158 characters, unique), the canonical is `{siteUrl}/ocean-health/`, `openGraph` and `twitter` match, and `robots` has no `noindex`

#### Scenario: Heading structure

- **WHEN** the rendered page is inspected
- **THEN** there is exactly one `<h1>` ("Ocean Health") and one `<h2>` per section

#### Scenario: Home card and sitemap

- **WHEN** the home page and the sitemap are built
- **THEN** the home card summary is "Daily sea surface temperature and its record, plus ocean heat, sea level rise and ocean acidification." (at most 120 characters) and the sitemap lists `/ocean-health/`

#### Scenario: Skeleton and registry agree

- **WHEN** the unit tests compare `CATEGORY_PAGES`, `CATEGORY_SKELETONS` and `LIVE_CATEGORY_SUMMARIES`
- **THEN** all three contain `ocean-health`, and the skeleton shows the intro, key figures and the first chart block in order

### Requirement: One Dataset JSON-LD credits every provider and origin present

The page SHALL declare exactly one schema.org `Dataset` in JSON-LD, built from the sections present, whose `isBasedOn` (typed `CreativeWork`) credits every provider and origin of those sections. Its `dateModified` SHALL be the latest data date of those sections, the sea level section counting its last observation (`data.endDate`), because NOAA LSA publishes no update date and its `meta.source.lastUpdated` is the API's retrieval time.

#### Scenario: All sections present

- **WHEN** the structured data is built from five sections
- **THEN** `isBasedOn` includes Copernicus Climate Pulse and C3S/ECMWF, Our World in Data as processor, Met Office HadSST, NOAA NCEI, the US EPA, IAP, MRI/JMA, CSIRO, NOAA Laboratory for Satellite Altimetry and the Hawaii Ocean Time-series (SOEST), and `variableMeasured` has one entry per section

#### Scenario: From present sections only

- **GIVEN** the sea level section is unavailable
- **WHEN** the structured data is built
- **THEN** `isBasedOn` has no NOAA LSA entry and `variableMeasured` has no sea level variable

#### Scenario: Nothing present

- **GIVEN** every section is unavailable
- **WHEN** the page renders
- **THEN** no `Dataset` JSON-LD is rendered

#### Scenario: Sea level is dated by its data

- **GIVEN** only the sea level section, with `data.endDate` `2025-02-15` and a retrieval-time `meta.source.lastUpdated`
- **WHEN** the structured data is built
- **THEN** `dateModified` is `2025-02-15`

### Requirement: The data sources page lists the new providers and origins

`/data-sources/` SHALL list, from the API catalog and with no web change, the two new providers and the origins OWID gained for ocean health.

#### Scenario: Catalog and page

- **WHEN** `GET /api/v1/data-sources` and `/data-sources/` are read
- **THEN** both show `copernicus-climate-pulse` and `noaa-lsa` with `ocean-health`, and OWID's origins list the HadSST, ocean heat content and Hawaii Ocean Time-series producers

### Requirement: Accessible, mobile-ready presentation using tokens only

The page SHALL take colors only from the design tokens, use `MeasureToggle` radio groups, give multi-series charts a legend and an accessible description, and follow the mobile bleed layout.

#### Scenario: Tokens only

- **WHEN** `designTokens.test.ts` runs
- **THEN** it passes with the new components

#### Scenario: No horizontal overflow at 360 px

- **WHEN** the page is rendered at 360 px width
- **THEN** the document does not scroll horizontally

#### Scenario: Axe finds no violations

- **WHEN** the axe E2E check runs on `/ocean-health/` in light and dark themes
- **THEN** it reports no violations

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/ocean-health.spec.ts` SHALL run against the fixture server, never a live provider.

#### Scenario: Coverage

- **WHEN** `npm run e2e` runs
- **THEN** the spec covers the render (heading, key figures, five charts with lazy ones scrolled into view, attribution links), both toggles, the NOAA acknowledgment and end-date note, the five tables, no stale or unavailable state, no console errors and no overflow on mobile

#### Scenario: Smoke tagging

- **WHEN** the spec is read
- **THEN** only render, toggle and overflow checks are tagged `@smoke`; header, SEO, attribution and provider-state checks are not

#### Scenario: Shared specs and placeholder examples

- **WHEN** the axe, SEO and sitemap specs and the unit and E2E suites are read
- **THEN** the axe, SEO and sitemap specs include the category and none uses `/ocean-health/` as a placeholder example

### Requirement: Key figures show ocean warming, sea level rise and acidity

After the daily SST figure the panel SHALL show, as server-rendered text derived from each section's payload, the ocean warming, the sea level rise and the acidity among its headline figures, each naming its period and its source.

#### Scenario: Ocean warming

- **GIVEN** the World anomaly is `+1.10` in 2025, the last year, and the highest World anomaly is `+1.21` in 2024
- **WHEN** the key figures render
- **THEN** the figure shows `+1.10 °C` in 2025 against the 1861–1890 average, and "Warmest year: 2024 (+1.21 °C)"
- **AND** when the last year is itself the highest, the second line says it is the warmest year since the first year of the series

#### Scenario: Sea level rise

- **GIVEN** 1993 is the first complete year, with an average of −19.26 mm, and 2024 the last one, with 81.86 mm
- **WHEN** the key figures render
- **THEN** the figure shows `+10 cm` (the change rounded to whole centimetres), the 1993 average to the 2024 average, and the published trend
- **AND** with fewer than two complete years the sea level figure is left out

#### Scenario: Ocean acidity

- **GIVEN** the first yearly pH average is 8.109 (1989) and the latest is 8.042 (2024)
- **WHEN** the key figures render
- **THEN** the figure shows `+17%` (the change in hydrogen ion concentration, `10^(first − latest) − 1`, rounded to a whole percent), pH 8.11 to 8.04, 1989–2024, at Hawaii
- **AND** a pH that rose shows a negative percentage and says "less acidic"

#### Scenario: Each figure names its source

- **WHEN** the key figures render
- **THEN** each figure ends with its source: Copernicus Climate Pulse, the Met Office Hadley Centre via Our World in Data, the NOAA National Centers for Environmental Information via Our World in Data (ocean heat), the NOAA Laboratory for Satellite Altimetry (both sea level figures), and the Hawaii Ocean Time-series via Our World in Data

### Requirement: The key figures panel shows only the figures with data

The panel SHALL sit between the intro and the daily chart and show the figures of every section whose payload is shown (fresh or under a stale notice), in the order SST, warming, ocean heat, sea level rise, sea level pace, acidity; it SHALL NOT be rendered when no figure is available.

#### Scenario: One provider unavailable

- **GIVEN** the NOAA LSA section is unavailable
- **WHEN** the page renders
- **THEN** the panel shows the other four figures and neither of the two sea level figures

#### Scenario: Every provider unavailable

- **GIVEN** every section is unavailable
- **WHEN** the page renders
- **THEN** no key figures panel is rendered

#### Scenario: One-sentence intro

- **WHEN** the page renders
- **THEN** the intro is one sentence listing the daily sea surface temperature and the ocean's annual warming, stored heat, sea level and pH

### Requirement: Each key figure states its method

Every figure of the key figures panel SHALL carry a one-line note on how it is calculated, as server-rendered text between its lines and its source.

#### Scenario: One note per figure

- **GIVEN** the five sections have data
- **WHEN** the key figures render
- **THEN** the daily figure says its anomaly compares the day with the average of the same calendar day
- **AND** the warming figure says it is an annual average against the pre-industrial reference period of the dataset
- **AND** the sea level figure says it uses the first and last complete years of satellite data with the annual signal removed
- **AND** the sea level pace figure says it is calculated by this site from NOAA's satellite data
- **AND** the ocean heat figure says it compares the average yearly heat gain down to 2,000 m and that values before 2005 are five-year averages
- **AND** the acidity figure says it is the change in hydrogen ion concentration

#### Scenario: Note of the trend comes from the payload

- **GIVEN** `trend.note` is `no glacial isostatic adjustment correction`
- **WHEN** the sea level figure renders
- **THEN** its note contains that text

### Requirement: The panel explains why its two temperature anomalies differ

When the daily and the annual figures are both shown and the daily reference period starts after the annual one ends, one line under the figures SHALL say that the two anomalies are not directly comparable and name the area, the time span and the reference period of each, with the daily area and both periods taken from the payloads.

#### Scenario: Both anomalies are shown

- **GIVEN** a daily baseline of 1991–2020 and an annual baseline of 1861–1890
- **WHEN** the key figures render
- **THEN** the line says the daily anomaly covers one day between 60°S–60°N against 1991–2020, and the annual one a whole year of the world's ocean against 1861–1890

#### Scenario: Only one anomaly is shown

- **GIVEN** the daily or the annual section has no data
- **WHEN** the key figures render
- **THEN** the line is not shown

#### Scenario: Reference periods do not follow each other

- **GIVEN** both sections use the same baseline
- **WHEN** the key figures render
- **THEN** the line is not shown

### Requirement: The ocean health page links to plastic pollution

`/ocean-health/` SHALL end with a link to `/plastic-pollution/` (a `NavigationLink` with a trailing-slash href, named with the category's title and a short sentence that says plastic in the ocean is covered there), rendered by the shared `RelatedCategoryLinks` component. The link SHALL NOT repeat any plastic pollution data and SHALL NOT change the page's sections, key figures or `Dataset`, and it SHALL render whatever the state of the page's sections (it needs no data).

#### Scenario: Link to plastic pollution

- **WHEN** `/ocean-health/` renders
- **THEN** it has a link to `/plastic-pollution/` below the sections

#### Scenario: Link without data

- **GIVEN** every section of the page unavailable
- **WHEN** the page renders
- **THEN** the link is still rendered

### Requirement: A key figure shows that the sea level rise is speeding up

The panel SHALL show, as its own figure derived from the sea level payload, the average rise per year in the first ten and in the last ten complete years of the record, with both periods, and the acceleration as a plain sentence. Each pace SHALL be the least-squares slope of the yearly averages, and the acceleration twice the quadratic coefficient of a least-squares parabola over every complete year. The unit `mm/year²` SHALL NOT appear.

#### Scenario: The rise is speeding up

- **GIVEN** the paces are 2.68 mm per year in 1993–2002 and 3.65 in 2015–2024, and the acceleration is 0.077 mm per year each year
- **WHEN** the key figures render
- **THEN** the figure is labelled "Sea level is rising faster" and shows `2.7 → 3.7` as its value and, under it, "mm per year, 1993–2002 compared with 2015–2024" and "Each year the sea rises about 0.08 mm faster than the year before."
- **AND** assistive technology reads the value as "from 2.7 to 3.7"
- **AND** its source is the NOAA Laboratory for Satellite Altimetry

#### Scenario: The rise is not speeding up

- **GIVEN** the earlier pace is not above zero, the later one is not higher than it, or the acceleration is not above zero, at the decimals shown
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence in the sea level section is shown, and the sea level rise figure is

#### Scenario: Not enough complete years

- **GIVEN** the first ten and the last ten calendar years between the first and the last complete year overlap, or one of those years is not complete
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence is shown

### Requirement: A key figure compares the pace of ocean heating

The panel SHALL show, as its own figure derived from the NOAA series at 0–2000 m of the ocean heat payload, how many times as fast the ocean has gained heat since 2005 as from the first year of that series to 2005, as the largest whole number the ratio exceeds, and the year with the most heat. It SHALL NOT show an energy unit.

#### Scenario: Heating more than twice as fast

- **GIVEN** the NOAA series is −10.17 in 1957, 10.17 in 2005 and 32.53 in 2025, its last and highest value
- **WHEN** the key figures render
- **THEN** the figure is labelled "Ocean heat is building up faster", shows `Over 2×` as its value and, under it, "Since 2005 the ocean has gained heat more than twice as fast as in 1957–2005." and "2025 holds the most heat on record."
- **AND** its source is the NOAA National Centers for Environmental Information, via Our World in Data

#### Scenario: Heating more than three times as fast

- **GIVEN** the ratio is 3.4
- **WHEN** the page renders
- **THEN** the figure shows `Over 3×`, and its text and the sentence of the section say "more than 3 times as fast"

#### Scenario: The last year is not the highest

- **GIVEN** the highest value of the series is in 2024 and the last one in 2025
- **WHEN** the key figures render
- **THEN** the figure names 2024 as the year with the most heat on record

#### Scenario: The comparison cannot be made

- **GIVEN** the NOAA series or its credit is missing, the series has no value in 2005 or no later one, did not rise before 2005, or the ratio is not above 2
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence in the ocean heat section is shown

### Requirement: The sections repeat the pace in one sentence

The sea level section and the ocean heat section SHALL each state the pace of their key figure in one short sentence, with the same values as the panel.

#### Scenario: Sea level sentence

- **GIVEN** the sea level pace figure is shown
- **WHEN** the sea level section renders
- **THEN** it says "The rise is speeding up: from 2.7 mm per year in 1993–2002 to 3.7 mm per year in 2015–2024."

#### Scenario: Ocean heat sentence

- **GIVEN** the ocean heat figure is shown
- **WHEN** the ocean heat section renders with either depth selected
- **THEN** it says that, down to 2,000 m, NOAA's data show the ocean gaining heat more than twice as fast since 2005 as in 1957–2005

### Requirement: The key figures fit narrow columns

No key figure SHALL overflow its column: the large value stays on one line, so it holds only the number, and units and periods go on the lines under it.

#### Scenario: Phone and two-column layouts

- **WHEN** the panel renders at 360 px and at 640 px, where it changes to two columns
- **THEN** every value fits inside its figure and the page has no horizontal scroll
