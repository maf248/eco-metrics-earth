# glacier-melting-page Specification

## Purpose

The `/glacier-melting/` page: intro sentence, key figures, four independently degrading sections (global glacier loss, glacier regions, reference glaciers and sea ice) with charts and data tables, attribution, SEO and structured data.

## Requirements

### Requirement: The page loads its four sections in parallel, server-side

`/glacier-melting/` SHALL be registered in `CATEGORY_PAGES` with `defineSectionedProviderCategoryPage` and four sections, each with its own `provider` and `load` (`fetchProviderPayloadFromBff` with a shape guard): `globalMass` (GlaMBIE), `regions` (GlaMBIE), `referenceGlaciers` (WGMS) and `seaIce` (NSIDC). The reads SHALL run concurrently and the content SHALL be server-rendered, in the HTML of a direct visit, with no loading fallback. The `seaIce` section SHALL use the freshness thresholds `silentDays: 2` and `noticeDays: 30`. The page's date for the sitemap SHALL be the latest of the section dates: `latestDate` of the sea ice payload, the 31 December of the last WGMS year, and `meta.source.lastUpdated` for the two GlaMBIE sections.

#### Scenario: Sections resolve independently

- **GIVEN** the WGMS read failing with a provider `502` and no snapshot
- **WHEN** the page renders
- **THEN** the other three sections render normally and the WGMS section shows the unavailable state under its heading

#### Scenario: Every read fails

- **GIVEN** all four reads failing for a reason other than a provider outage
- **WHEN** the page loads
- **THEN** the load throws and nothing is cached

#### Scenario: Complete HTML on a direct visit

- **WHEN** `/glacier-melting/` is requested without executing JavaScript
- **THEN** the `<h1>`, the intro sentence, the key figures, the four section headings, the data tables and the `Dataset` JSON-LD are present outside any hidden element

#### Scenario: Sitemap date comes from the data

- **GIVEN** a sea ice payload whose `latestDate` is 2026-12-01
- **WHEN** the registry's `lastModified` is evaluated
- **THEN** it is `2026-12-01`

### Requirement: The intro sentence is derived from the payloads

The page SHALL open with one sentence built from the payloads of the global mass change and sea ice sections, never hard-coded: "Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 36% smaller than in 1979–1988." The glacier clause SHALL round the total mass change to two significant figures and take the start and end years from the payload ("from {startYear} to {endYear}"); the sea ice clause SHALL use the same derived value as the third key figure (one pure function feeds both) and name its comparison window from the payload, as "N% smaller than in {first window}" for a loss and "N% larger than in {first window}" for a gain, with the whole percent. A clause whose section has no shown payload SHALL be left out; with neither, no intro is rendered.

#### Scenario: Both clauses

- **GIVEN** the real payloads
- **WHEN** the intro is built
- **THEN** it reads "Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023, and Arctic summer sea ice is 36% smaller than in 1979–1988."

#### Scenario: A gain

- **GIVEN** a window change of +5%
- **WHEN** the clause is built
- **THEN** it reads "Arctic summer sea ice is 5% larger than in 1979–1988"

#### Scenario: Intro and figure agree

- **WHEN** the intro clause and the third key figure are built from one payload
- **THEN** both show the same whole percent and the same first window

#### Scenario: One section missing

- **GIVEN** no sea ice payload
- **WHEN** the intro is built
- **THEN** it reads "Glaciers worldwide lost 6,500 billion tonnes of ice from 2000 to 2023."

#### Scenario: No section

- **GIVEN** neither payload
- **WHEN** the page renders
- **THEN** no intro paragraph is rendered

### Requirement: Key figures state three numbers, each from its own section

A key figures panel SHALL follow the intro with three figures in this order, each derived from its own section's shown payload, each with a label, a value, its period, a one-line method and its source, and with no analogy (no comparison to buildings, countries or ice sheets):

1. Ice thickness lost by the reference glaciers since 1970 (WGMS): the cumulative value of the last year divided by 1000 and by 0.9, in whole metres of ice ("31 m"), with the water equivalent ("28 m w.e.") and the period ("1970-2025"), the number of glaciers of the last year and the most negative year with its value ("2023, -1.2 m w.e."); the method line SHALL say the annual values are added from 1971 and that ice thickness is the water equivalent divided by 0.9.
2. Ice lost by the world's glaciers (GlaMBIE): the sum of the annual mass change in whole gigatonnes with its period ("6,542 Gt, 2000-2023"), the sea level equivalent in whole millimetres at 362 Gt per millimetre ("18 mm") and the mean annual loss of the first and the second half ("231 Gt a year in 2000-2011 and 314 Gt a year in 2012-2023"); the method line SHALL name the 362 Gt per millimetre conversion.
3. Arctic summer sea ice (NSIDC): the signed whole percent change between the mean September extent of the first `SEA_ICE_COMPARISON_WINDOW_YEARS` (a named constant, 10) complete Septembers of the record and that of the latest 10 ("−36%", real minus sign U+2212), computed from the unrounded window means, with the two means and windows ("7.21 million km2 in 1979–1988 and 4.61 in 2017–2026"); the method line SHALL say that each window averages ten Septembers, each the average of its daily extents. With fewer than 2 × 10 complete Septembers the figure SHALL be left out.

The panel SHALL render only the figures whose section has a shown payload and SHALL NOT render when none has. A section's stale notice or unavailable state SHALL stay in that section's slot, never on the panel. The figures SHALL be server-rendered text with the real minus sign, and every number SHALL come from a pure function over the payload.

#### Scenario: Reference glacier figure

- **GIVEN** the WGMS payload with `cumulative` -28109 in 2025 and 59 glaciers
- **WHEN** the figure is built
- **THEN** the value is "31 m", the secondary line has "28 m w.e.", "1970-2025" and "59", and it names 2023 and -1.2 m w.e.

#### Scenario: Global loss figure

- **GIVEN** the GlaMBIE global payload
- **WHEN** the figure is built
- **THEN** the value is "6,542 Gt", the lines name "18 mm" of sea level rise and the means "231" and "314" Gt a year for 2000-2011 and 2012-2023

#### Scenario: Sea ice figure

- **GIVEN** the real Arctic `september.mean` series (1979 to 2026)
- **WHEN** the figure is built
- **THEN** the value is "−36%" and the line names 7.21, 4.61 and the windows 1979–1988 and 2017–2026

#### Scenario: September never complete

- **GIVEN** an Arctic `september.mean` with fewer than 20 non-null values (2 × the window)
- **WHEN** the panel is built
- **THEN** the sea ice figure and the sea ice clause of the intro are left out

#### Scenario: A section without a payload

- **GIVEN** the sea ice section unavailable
- **WHEN** the panel is rendered
- **THEN** it has two figures, and the unavailable state is inside the sea ice card

### Requirement: Global glacier loss as bars with a cumulative view

The first section SHALL be a card with the heading "Global glacier loss" and a bar chart of the annual mass change in gigatonnes (bars downward from a zero baseline, one categorical color, not deferred), with a `MeasureToggle` "By year / Cumulative". The cumulative view SHALL draw the running sum as an area, and the chart SHALL remount when the view changes. The tooltip SHALL show the year, the mass change with its uncertainty and its level, the thickness in m w.e. and the sea level equivalent in millimetres (annual or cumulative following the toggle). A `YearDataTable` SHALL list, newest first: year, mass change (Gt), uncertainty (Gt, with its confidence level named in the header, e.g. "± uncertainty (95% CI)" or "(1σ)" as verified), thickness (m w.e.), cumulative mass (Gt) and cumulative sea level (mm), and the section SHALL say the uncertainty of a sum is not the sum of the uncertainties (no cumulative uncertainty is shown). The confidence level SHALL be the one the GlaMBIE paper or documentation states and SHALL be named in the column header and the tooltip, never just "error". The card SHALL show the GlaMBIE citation next to the data and its stale notice or unavailable state under its heading.

#### Scenario: Bars start at zero

- **WHEN** the by-year option is built
- **THEN** the series is a bar series, every value is at or below zero for the real data and the value axis includes zero

#### Scenario: Cumulative view

- **WHEN** the cumulative option is built
- **THEN** the last point is -6542 Gt and the tooltip names 18.1 mm

#### Scenario: Toggle remounts the chart

- **WHEN** the user switches to Cumulative
- **THEN** the chart is remounted (new `chartKey`), no request is made and a hidden live region announces the view

#### Scenario: Uncertainty level is named

- **WHEN** the table header and a tooltip are read
- **THEN** both name the confidence level of the uncertainty and neither is labelled only "error"

#### Scenario: Table

- **WHEN** the table is read
- **THEN** it has 24 rows, 2023 first, with an em dash for no value, and 2023's cumulative column reads -6,542

### Requirement: Glacier regions ranking with a measure toggle

The second section SHALL be a card headed "Glacier regions" with a sorted horizontal bar chart of the 19 regions, deferred with `RenderWhenVisible`, and a `MeasureToggle` "Thickness (m w.e.) / Mass (Gt)". Thickness is the sum of a region's annual m w.e. and mass the sum of its annual Gt over the payload's years. The bars SHALL draw the loss as a positive length with the largest loss first, the order SHALL change with the toggle, and the tooltip and table SHALL print the signed values with the real minus sign. A ranking table with both measures as columns SHALL have sortable headers (`SortHeader`, `aria-sort` on the active one), a rank by the sort measure and human-readable region names. A note SHALL say that "Greenland periphery" and "Antarctic and subantarctic" are the glaciers around the ice sheets, not the ice sheets, and that thickness is per unit of glacier area, so a small region can lead one measure and a large one the other.

#### Scenario: Order follows the toggle

- **WHEN** the thickness option is built from the real payload
- **THEN** Central Europe is first (-25.5 m w.e.) and Antarctic and subantarctic last (-3.5)
- **AND** after switching to mass Alaska is first (-1,474 Gt) followed by Greenland periphery (-850) and Arctic Canada North (-730)

#### Scenario: Sorting the table

- **WHEN** the user presses the Mass header
- **THEN** the table sorts by mass, the header is `aria-sort`, and a second press reverses the order

#### Scenario: Signed values

- **WHEN** a tooltip or a table cell is read
- **THEN** a loss is written with U+2212 (for example `−1,474 Gt`)

#### Scenario: Region names

- **WHEN** the table is read
- **THEN** every name is human-readable ("Western Canada and USA", not `2_western_canada_us`)

### Requirement: The long record shows the cumulative change since 1970

The third section SHALL be a card headed "Long record: reference glaciers" with a line chart of the cumulative mass change since 1970 in metres of water equivalent (deferred with `RenderWhenVisible`, value axis including zero, a labelled zero line), a tooltip with the annual and cumulative values in m w.e., the ice thickness equivalent in metres and the number of glaciers, and a sentence that gives the conversion ("28 m of water equivalent is about 31 m of ice") and explains that the record starts in 1970 because it rests on few glaciers before (35 in 1970, about 60 now, values from the payload), so early years are less representative, and that WGMS averages per glacier region (one averaged value for each of the 19 mountain regions, so well-observed regions do not dominate) and each region counts equally. A `YearDataTable` SHALL list, newest first: year, annual (mm w.e.), cumulative (m w.e.), cumulative ice thickness (m) and glaciers. The card SHALL show the WGMS citation next to the data.

#### Scenario: Cumulative line

- **WHEN** the option is built from the real payload
- **THEN** the series starts at 0 in 1970 and ends at -28.1 m w.e. in 2025

#### Scenario: Caveat

- **WHEN** the card is read
- **THEN** it states the first and last glacier counts from the payload and that the record starts in 1970

#### Scenario: Table

- **WHEN** the table is read
- **THEN** 2025 is first and 1970 last, with its cumulative value 0

### Requirement: Sea ice overlay and extremes share one hemisphere toggle

The fourth section SHALL be one card headed "Sea ice" with one `MeasureToggle` "Hemisphere: Arctic / Antarctic" (Arctic first, component state, nothing fetched) that drives both charts and both tables. The first chart SHALL be a multi-year overlay of the daily extent, one line per year on a shared calendar-day axis: earlier years `muted`, silent and without symbols; the latest year and the record-low year highlighted with the first palette colors (one line named for both roles when they coincide); the 1981-2010 average as a dashed series; the legend and axis tooltip listing only those; muted lines drawn with `connectNulls`, highlighted lines never connected across a gap; a value axis that starts at zero; and a sentence under the chart saying what the grey, highlighted and dashed lines are and that gaps in early years are bridged on the grey lines only. It SHALL be deferred with `RenderWhenVisible`. A date-keyed `RowDataTable` SHALL list the 90 most recent days, newest first (date, extent, 1981-2010 average, difference signed with U+2212) with the note "Showing the most recent 90 days". The second chart SHALL be a line chart of each complete year's minimum and maximum extent from `annual.startYear` to `annual.endYear` (two series, zero baseline, deferred), with a `YearDataTable` (year, minimum, maximum, September average) and a sentence naming the first and last complete year and saying that the current year is left out until complete, with the year and the data end date taken from the payload. The chart SHALL remount when the hemisphere changes. The card SHALL show the NSIDC citation next to the data.

#### Scenario: Highlighted years

- **GIVEN** the real data
- **WHEN** the Arctic option is built
- **THEN** the highlighted series are named 2026 (latest) and 2012 (record low), every other year is muted and the dashed series is the 1981-2010 average
- **AND** switching to Antarctic names 2026 and 2023

#### Scenario: Record in the latest year

- **GIVEN** a payload whose record-low day is in the latest year
- **WHEN** the option is built
- **THEN** one highlighted line is named for both roles

#### Scenario: Zero baseline

- **WHEN** either chart option is built
- **THEN** the value axis minimum is 0

#### Scenario: Complete years only

- **WHEN** the extremes option and table are built from the real data
- **THEN** they run from 1979 to 2025 and 2026 is absent
- **AND** the note names 2026 and 1 December 2026 from the payload

#### Scenario: Table bounded to 90 days

- **WHEN** the daily table is read
- **THEN** it has 90 rows, the latest date first, and the note says "Showing the most recent 90 days"

#### Scenario: Toggle

- **WHEN** the user selects Antarctic
- **THEN** both charts and both tables show the Antarctic, the charts remount, no request is made and a hidden live region announces the hemisphere

### Requirement: Each section degrades independently

Each of the four sections SHALL be rendered through `ProviderBackedContent` inside a card with its own `<h2>`: fresh data renders the body; stale data (up to 7 days silently, 7 to 30 days under the stale notice, the sea ice section 2 and 30) renders the body with the notice under the heading; a provider outage or data older than the limit replaces the body with the unavailable state under the same heading; a failed read (our own BFF) renders nothing, heading included. A section without a shown payload SHALL contribute no key figure, no intro clause and nothing to the `Dataset`.

#### Scenario: Stale WGMS data

- **GIVEN** a WGMS snapshot 10 days old
- **WHEN** the page renders
- **THEN** the long record shows under the stale notice and the other sections are unaffected

#### Scenario: Static sections are always fresh

- **GIVEN** both GlaMBIE payloads
- **WHEN** the page renders
- **THEN** neither shows a stale notice

#### Scenario: Failed section

- **GIVEN** the regions read failing in our BFF
- **WHEN** the page renders
- **THEN** the regions card is absent, the rest renders, and the failure is reported once per window

### Requirement: Page metadata, one Dataset, attribution and accessibility

The page SHALL be indexable (no `noindex`), with the title override "Glacier Melting & Sea Ice Data" (the `<h1>` and navigation stay "Glacier Melting"), the live description of `page-metadata`, and exactly one schema.org `Dataset` JSON-LD built from the shown sections only (`temporalCoverage` from the earliest start to the latest end of the shown sections, one `variableMeasured` per shown section, `isBasedOn` the providers and origins present, each typed `CreativeWork` with its license URL). Each card SHALL credit its source next to its data (`DataAttribution`, `OriginCredit` or the citation), `/data-sources/` SHALL list the GlaMBIE dataset and the WGMS and NSIDC providers with their citations from the API, and every chart SHALL have a collapsed "View data table" text equivalent. Colors SHALL come only from tokens, charts SHALL set their own `aria.label.description` (the generated one prints `null` as "NaN") and the page SHALL pass the axe checks of the E2E suite in both themes.

#### Scenario: One Dataset

- **WHEN** the HTML of the page is read
- **THEN** it has one `"@type":"Dataset"` block and every `isBasedOn` entry is a `CreativeWork`

#### Scenario: Dataset follows the shown sections

- **GIVEN** the sea ice section unavailable
- **WHEN** the Dataset is built
- **THEN** it has no NSIDC source and no sea ice variable

#### Scenario: Indexable with a title override

- **WHEN** `/glacier-melting/` is requested
- **THEN** `<title>` is "Glacier Melting & Sea Ice Data | eco-metrics earth", the `<h1>` is "Glacier Melting" and there is no `noindex`

#### Scenario: Data sources page

- **WHEN** `/data-sources/` is read
- **THEN** it lists `glacier-melting-glambie`, `wgms` and `nsidc` with their full citations and DOIs and, for GlaMBIE and WGMS, the license `Open access with citation, CC BY 4.0 per the WGMS data policy` linking to `https://wgms.ch/data_policy/`

#### Scenario: Accessibility

- **WHEN** axe runs on `/glacier-melting/` in light and dark mode
- **THEN** it reports no violations

### Requirement: Charts are lazy and the page is light on mobile

Only the first chart (global glacier loss) SHALL render without `RenderWhenVisible`; the other four (regions, long record, sea ice overlay, sea ice extremes) SHALL be deferred with a same-height skeleton in the server HTML. Every chart SHALL load through the lazy chart entries and hold its height with `ChartSkeleton`, and chart boxes SHALL use the shared box classes. `CATEGORY_SKELETONS['glacier-melting']` SHALL repeat the page layout down to the first chart (intro, three key figures, the first card with toggle, chart and table), and the navigation spec SHALL measure that nothing above the fold moves when the page arrives. The category SHALL have a home card summary of at most 120 characters.

#### Scenario: Deferred charts

- **WHEN** the page is rendered on the server
- **THEN** the four lower charts are skeletons in the HTML and mount when they scroll into view

#### Scenario: Skeleton matches the page

- **WHEN** a client navigation to `/glacier-melting/` is pending
- **THEN** the skeleton shows the header, then the declared blocks, and the layout drift at arrival is within the E2E threshold

#### Scenario: Registry and skeleton in sync

- **WHEN** the keys of `CATEGORY_PAGES` and `CATEGORY_SKELETONS` are compared
- **THEN** they are the same set and include `glacier-melting`

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/glacier-melting.spec.ts` SHALL run against the local fixture server (`/wgms`, `/nsidc`) and the bundled GlaMBIE file, never a live provider, and SHALL cover: the heading and intro; the three key figures; the four section headings; the sort of the ranking table; both toggles (cumulative view, hemisphere); the 90-day table; the page title, description, canonical and absence of `noindex`; the `Dataset` JSON-LD; the sitemap entry of `/glacier-melting/`; and an axe pass in both themes. Only render, overflow and main-control checks SHALL be tagged `@smoke`. The category navigation, SEO and data sources specs SHALL treat the category as live, and the specs that used `glacier-melting` as a placeholder SHALL use `plastic-pollution`.

#### Scenario: Specs pass

- **WHEN** `npx nx e2e web -- e2e/glacier-melting.spec.ts --project=chromium-desktop --trace=off --skipNxCache` runs
- **THEN** every test passes against the fixtures

#### Scenario: Navigation to a placeholder

- **WHEN** the navigation spec follows a link to a placeholder category
- **THEN** it uses `plastic-pollution` and sees the "coming soon" text
