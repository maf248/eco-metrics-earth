# Design

## Context

See `proposal.md` for the motivation. The page follows the sectioned OWID pages (`deforestation`, `air-quality`). Facts measured against the live provider on 2026-12-30:

| Section      | OWID chart                                                  | Column                                                              | Years                           | World value                       |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------- | --------------------------------- |
| Burned area  | `annual-area-burnt-by-wildfires`                            | `area_ha`                                                           | 2012-2026                       | 265,367,600 ha in 2025            |
| Burned share | `share-of-the-total-land-area-burnt-by-wildfires-each-year` | `share_area_ha`                                                     | 2012-2026                       | 1.88% in 2025                     |
| Year so far  | `cumulative-area-burnt-by-wildfires-by-week`                | `_<year>_area_ha_cumulative`                                        | weeks 1-52, one column per year | 225,396,380 ha at week 49 of 2026 |
| What burns   | `annual-burned-area-by-landcover`                           | `savannas`, `shrublands_grasslands`, `forest`, `croplands`, `other` | 2002-2025                       | 43 / 43 / 7 / 7 / 0.1% in 2025    |
| CO2          | `annual-carbon-dioxide-emissions`                           | `co2`                                                               | 2003-2026                       | 4,620 Mt in 2025                  |

- The weekly and annual series agree: the last cumulative value equals the annual total, and the sum of the countries equals World.
- **Land cover is a different measurement** (MODIS MCD64 only). Its 2025 World total is 333 million ha against 265 in the annual series, and by country the gap goes both ways (Canada 4.4 against 7.4; Australia 50.6 against 35.7).
- The latest year is incomplete until OWID publishes it in full. The dataset updates about once a month.
- Every update publishes the dataset as a **new version with new indicator ids** (`datasetVersion` `2026-12-10`, ids 1366xxx).
- License: OWID records CC BY 4.0 for the GWIS series, linking `https://gwis.jrc.ec.europa.eu/about-gwis/data-license`. That page licenses the content owned by the EU under CC BY 4.0, asks for credit and for changes to be indicated, and warns that third-party content may need separate permission, naming none. The land area behind the share is FAO, CC BY 4.0.

## Goals / Non-Goals

**Goals:** one idea per section; every sentence built from the payload; no figure from an incomplete year outside the "year so far" section; no manual step when a year closes or a new one opens.

**Non-Goals:** a new palette, a new chart type or a generic abstraction for future categories.

## Decisions

### 1. Decisions made by the user

- Sections beyond the base: what burns, and CO2. PM2.5 and the number of fires stay out.
- The page opens with a short question, then the figures.
- The map opens on the share of land, with a toggle to hectares.
- `wildfires` takes the burning tree and `deforestation` gets the "denser felling" drawing (`assets/deforestation-icon.svg`).
- Wording highlights figures and never concludes ("In 2025, X burned. In 2024, Y."), and is never hard-coded.

### 2. Indicator ids are resolved from the chart, not pinned

The other OWID categories pin the id of a metadata indicator. Here a pinned id would keep answering with the December 2026 version, so the update date would never move and 2026 would never count as complete.

`OwidClient.getGrapherIndicatorIds(slug)` reads `/grapher/<slug>.metadata.json?useColumnShortNames=true` and returns the indicator id of each column. The services then call the existing `getIndicatorMetadata(id)` for the unit, dataset name, version and `updatedAt`.

- _Pin the ids and update them by hand every month:_ fails silently. Rejected.
- _Use the CSV alone, without metadata:_ loses the unit check and the provider's date. Rejected.

### 3. A year is complete when the provider updated the data after it ended

`lastCompleteYear` is the latest year with a World value that is before the UTC year of the indicator's `updatedAt`. With an update on 2026-12-11 it is 2025; after an update in 2027 it becomes 2026, with no code change. The burned area and emissions payloads end at that year, so no consumer can show a partial year by mistake.

- _Use the server's date:_ on 1 January it would declare complete a year whose last weeks have not arrived. Rejected.
- _Parse "The 2026 data is incomplete" from the description:_ depends on prose. Rejected.

### 4. Four endpoints, one per section

`burned-area` (area and share), `year-to-date`, `land-cover` and `emissions`. This is the pattern of the sectioned pages: a chart that changes takes down only its section. The map, the ranking, the bars and the key figures read `burned-area`.

- _One endpoint:_ a single renamed column would take the page down. Rejected.

### 5. The year so far uses a band, not one line per year

The user approved the current year highlighted and the rest in gray. Sending 15 weekly curves for each of 249 places is 880 KB of JSON (260 KB gzip) inside a page whose largest sibling is about 920 KB of HTML in total. The payload carries four curves per place instead: current year, previous year, and the lowest and highest value of the earlier complete years at each week. The gray band shows the same thing (what earlier years looked like), and one shape is easier to read than 13 crossing lines.

- _All the lines for World only and a band for countries:_ two charts for one section. Rejected.
- _Fetch each country on demand:_ the site has no client-side data fetching; it would add a pattern for one chart. Rejected.

The band reuses the stacked-series technique of `buildConfidenceBandSeries`, drawn with the existing `muted` series role. The week axis shows month labels; the tooltip says "Week N".

### 6. What burns is one horizontal stacked bar for the world

Four parts of one whole in one year: a single 100% bar with its labels as HTML text, using categorical chart tokens. `other` (0.1%) counts in the total and appears in the table, not in the bar. The section names its own source measurement and never shows its hectares next to the annual total.

- _Donut:_ four values, two of them equal, are harder to compare. Rejected.
- _Stacked area since 2002:_ more data than the idea needs; the years are in the table. Rejected.

### 7. Map classes

Fixed breaks on the existing five-step `heat` ramp, so a color means the same in every year:

- Share of land: < 0.1, 0.1-1, 1-5, 5-15, >= 15%. In 2025: 110, 67, 39, 16 and 4 of 236 places.
- Hectares: < 10 thousand, 10-100 thousand, 100 thousand-1 million, 1-10 million, >= 10 million.

A place without a value is "No data", never 0; a reported 0 is in the first class.

### 8. Selection

The map, the ranking and the bars per year share one selected place, as in `AirPollutionExplorer`; choosing it again returns to World. The year so far and CO2 have their own country selector, as in the other sectioned pages. All default to World.

### 9. Reuse

API: `buildYearAlignedEntities`, `roundTo`, `ProviderSnapshotService`, `OwidProviderStatus`, `buildOwidEnvelope`, `ProviderDataError`. Web: `defineSectionedProviderCategoryPage`, `fetchProviderPayloadFromBff`, `isYearAlignedCountryData`, `ProviderSection`, `CountryExplorer`, `MeasureToggle`, `YearSlider`, `ChoroplethMap`, `MapLegend`, `ChartPanel`, `LazyColumnEChart`, `SortHeader`, `YearDataTable`, `RowDataTable`, `DataAttribution`, `OriginCredit`, `SegmentedText`, `buildDatasetJsonLd`, `RelatedCategoryLinks`.

### 10. Wording

- Key figures: "In {year}, **{x} million hectares** burned worldwide. In {year - 1}, it was {y} million." and "The highest year since {start} was {peak}, with {z} million hectares."
- Banned in the page copy: "only", "worse", "better", "improving", "falling", "alarming", causes and predictions.
- "Places", not "countries", when they are counted (the data includes territories).
- Methodology, in plain words: satellites miss small fires and those under clouds or dense canopy; planned and farm burning is included when it is large enough to be seen; land that burns twice in a year counts twice; the CO2 is what fires release, before any regrowth.

"Before any regrowth" is not stated by the provider for this series; OWID only says that later regrowth can offset part of the emissions. The copy says exactly that.

## Risks / Trade-offs

- [OWID renames a chart or a column] -> that section serves its snapshot and Sentry reports it; the others keep working.
- [OWID republishes in January without the last weeks of December] -> the year would close slightly early; the next monthly update corrects it. Accepted.
- [The `updatedAt` of the area and share indicators differ across a year end] -> the payload uses the earlier of the two years.
- [In early January there is no column for the new year] -> the section keeps showing the latest year that has World values.
- [Weekly payload weight, about 180 KB plus the fourth curve] -> covered by a payload size check in the tasks; the ceiling is 300 KB of JSON.
- [Navigation grows to 13 items] -> the sidebar and the mobile bar already scroll; checked by the `@smoke` navigation tests.
- [Returning visitors know the burning tree as deforestation] -> accepted by the user; the new icon shows a felled forest.

## Migration Plan

Deploy the API before the web, as for any new payload. The page is generated on its first request. Rollback: revert the commit; the four snapshot objects can stay in the bucket.
