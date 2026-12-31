# OWID E2E fixtures

Trimmed captures of the real OWID responses, served by the E2E fixture server. The energy CSV
(`electricity-production-by-source.csv`) is the unedited capture for World, Algeria, Argentina, Bosnia and
Herzegovina and Spain; the API test copy under `apps/api/__tests__/energy-sources/fixtures/` differs
intentionally (hand-edited for edge cases).

## Ocean health

Captured once by hand on 24 Nov 2026 from the exact URLs the API uses
(`v=1&csvType=filtered&useColumnShortNames=true&tab=chart`, plus the `country` filter below). They are
never refreshed inside a test.

- `sea-surface-temperature-anomaly.csv`: `country=OWID_WRL~OWID_NH~OWID_SH`, 1850-2025. The partial
  current year (2026) was removed by hand so the fixture does not depend on the clock the API caps the
  series with.
- `ocean-heat-content-upper.csv` and `ocean-heat-top-2000m.csv`: `country=OWID_WRL`, 1955-2025. Blank
  cells are as returned (each source covers a different span, for example CSIRO ends in 2015).
- `seawater-ph.csv`: no `country` and no `time`; the chart is date-indexed (`entity,day,...`, no `code`).
  Unedited: 345 rows from 1988-10-31 to 2024-12-20, with the blank yearly averages of the first year.
- `indicator-<id>-metadata.json`: captures of
  `https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`, trimmed to the fields the API reads
  plus `origins`, and to `dimensions.entities.values`. Ids: `1357160` (HadSST anomaly, mean), `1357159`
  (heat content 0-700 m), `1357158` (heat content 0-2000 m) and `1357137` (pH, monthly). The
  `origins[].license` objects are kept as returned.

## Air quality

The files of `apps/api/__tests__/air-quality/fixtures/`, whose README gives the URLs and the
procedure: World, Africa, European Union (27), Kosovo and 21 countries and territories, with the
real values.

- `outdoor-air-pollution-exposure.csv` (1998-2024) and `long-run-air-pollution.csv` (1950-2022, four pollutants).
- `indicator-1229362-metadata.json` (PM2.5) and `indicator-1013701-metadata.json` (sulfur dioxide).

Facts the E2E spec relies on: 2 of the 22 places meet the guideline in 2024 (Iceland, Reunion);
World PM2.5 is 17% below its 2015 peak; Hungary has the largest fall (-48%) and Papua New Guinea the
largest rise (+175%); Qatar is the dirtiest. Years of life lost, exposure and sources come from the
committed datasets of the API, not from fixtures.

## Deforestation

Captured once by hand on 27 Nov 2026 from the exact URLs the API services build
(`v=1&csvType=filtered&useColumnShortNames=true&tab=chart`, the `country` allowlist and the `time`
range below), then trimmed to 20 entities: World, Brazil, China, Russia, Nauru (0 ha of forest in
every year, so no percentage change), Sudan, South Sudan, Argentina, Uruguay (879,440 ha in 1990),
Ireland and Luxembourg (both under the 1 million ha ranking threshold, with blank drivers in some
years), Indonesia, Democratic Republic of Congo, Paraguay, Burkina Faso, Benin, Canada, India,
Tanzania and Angola. Every entity has a shape in the map geometry. Rows are otherwise as returned,
so the World values are the real ones (4,343,532,500 ha in 1990, 4,140,214,500 in 2025; 33.472633%
and 31.905802%). They are never refreshed inside a test. The same captures, with the same
procedure, live under `apps/api/__tests__/deforestation/fixtures/` for the API tests.

- `forest-area-km.csv`: `https://ourworldindata.org/grapher/forest-area-km.csv`, `time=1990..2026`
  (the data ends in 2025), column `_1a_forestarea`.
- `forest-area-as-share-of-land-area.csv`:
  `https://ourworldindata.org/grapher/forest-area-as-share-of-land-area.csv`, `time=1990..2026`,
  column `forest_share`. The chart reaches back to the year 1000; only 1990 onwards is requested.
- `tree-cover-loss-by-dominant-driver.csv`:
  `https://ourworldindata.org/grapher/tree-cover-loss-by-dominant-driver.csv`, `time=2001..2026`
  (the data ends in 2024), seven driver columns in one download. Nauru is not in this chart.
- `indicator-1129226-metadata.json` (forest area, FAO FRA 2025), `indicator-1132530-metadata.json`
  (share of land covered by forest) and `indicator-1104660-metadata.json` (tree cover loss driven by
  agriculture, one of the seven drivers): captures of
  `https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`, trimmed to the fields the API
  reads plus `origins` (as returned), and to the entities above in `dimensions.entities.values`.

Facts the E2E spec relies on: the key figures read "a net 203 million hectares" and "31.9%"; of the
19 countries, 4 started under 1 million ha of forest (Nauru, Luxembourg, Ireland, Uruguay) and are
listed after the ranked ones when sorting by percentage; Brazil has the largest net loss
(-132,357 thousand ha, -21.4%) and Burkina Faso the largest percentage loss (-61.0%); Ireland has a
blank hard commodities value in 2024 and a blank shifting cultivation value in every year.

## Living Planet Index

Captured once by hand on 28 Nov 2026 and committed unedited (the same files as under
`apps/api/__tests__/endangered-species/fixtures/`). They are never refreshed inside a test.

- `living-planet-index.csv`: `https://ourworldindata.org/grapher/global-living-planet-index.csv?v=1&csvType=filtered&useColumnShortNames=true&tab=chart&country=World~Africa~Asia and Pacific~Europe and Central Asia~Latin America and the Caribbean~North America`
  (names URL-encoded). Six entities, 1970-2022, columns `lpi_final`, `ci_high` and `ci_low`. Asia and
  Pacific, Europe and Central Asia and Latin America and the Caribbean have an empty `code` column, as
  returned. The query string is ignored by the fixture server.
- `indicator-1324884-metadata.json`: `https://api.ourworldindata.org/v1/indicators/1324884.metadata.json`
  (`updatedAt` 2026-10-08).

## Plastic pollution

Copies of the API test fixtures in `apps/api/__tests__/fixtures/plastic-pollution/`, captured by hand
on 4 Dec 2026 from the exact URLs the API reads (`https://ourworldindata.org/grapher/<slug>.csv` and
`https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`; the query string is ignored by the
fixture server). They hold the real 2020 values of Cottom et al. for 243 entities, so every map class
is populated and the API passes its 150-country check.

- `plastic-pollution.csv` (total and per person pollution, `plas_em_per_cap` and `plas_em_total`),
  `plastic-waste-vs-pollution.csv` (waste per person, with the income classification).
- `indicator-1134064-metadata.json`, `indicator-1134067-metadata.json` and
  `indicator-1134053-metadata.json`, trimmed to the fields the API reads plus `origins`.

Hand edits: Africa and High-income rows were added to the first CSV and the per person value of Nauru
was blanked in the second, to exercise the allowlist and the blank-value path.

## Reforestation (FAO FRA 2025 table 1d)

Copies of the API test fixtures in `apps/api/__tests__/fixtures/reforestation/`, captured by hand on
6 Dec 2026 from the exact URLs the API reads (`https://ourworldindata.org/grapher/<slug>.csv` with
`csvType=filtered`, `useColumnShortNames=true`, `tab=chart` and an explicit `country` allowlist, and
`https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`; the query string is ignored by the
fixture server). They hold the real values of the five FRA 2025 reporting periods (the OWID years
1990, 2000, 2010, 2015 and 2020) for 127 to 139 countries, no World and no region, so the API passes
its check of 100 countries and 50 per period.

- `annual-forest-expansion.csv` (`_1d_expansion`), `annual-afforestation.csv` (`_1d_afforestation`)
  and `annual-deforestation.csv` (`_1d_deforestation`), hectares per year. Brazil reports 0 expansion
  from 2010-2015 and Algeria has a value in every period; Angola, Australia, Azerbaijan, Bangladesh
  and others appear in only some periods, which exercises the missing-period path.
- `indicator-1129222-metadata.json`, `indicator-1129224-metadata.json` and
  `indicator-1129225-metadata.json` (`https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`,
  `updatedAt` 2026-08-12): the unit `hectares per year` the API checks, plus `origins`.

No hand edits.

## Wildfires

Copies of `apps/api/__tests__/wildfires/fixtures/` (captured once by hand on 30 Dec 2026; its README
holds the exact requests, the trimming and the 14 entities). The World values are the real ones.

- `annual-area-burnt-by-wildfires.csv` and
  `share-of-the-total-land-area-burnt-by-wildfires-each-year.csv`: area burned per year, 2012 to 2026.
- `cumulative-area-burnt-by-wildfires-by-week.csv`: one row per week, one column per year; 2026 ends
  at week 49.
- `annual-burned-area-by-landcover.csv` (World only) and `annual-carbon-dioxide-emissions.csv`.
- `<slug>.metadata.json` of the five charts, which the API reads to learn the current indicator ids,
  and `indicator-1366730`, `-1366795`, `-1366799`, `-1366800` and `-1366906-metadata.json`.

Facts the E2E spec relies on: 265 million hectares in 2025, 351 in 2024 and 444 in 2015; South Sudan
has the largest share of land burned in 2025 (23.12%) and Australia the most hectares (35,686,836);
Spain burned 397,253 hectares in 2025; American Samoa reports 0 every year; Aland Islands has no share.
