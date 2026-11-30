# Design

## Context

Every source was checked at its origin on 2026-11-30.

| Data                        | Source                                                                                     | Access                                                       | License   |
| --------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | --------- |
| PM2.5 by country, 1998–2024 | SatPM V5.GL.06, Washington University in St. Louis (van Donkelaar et al. 2021)             | OWID chart `outdoor-air-pollution-exposure`, indicator 1229362           | CC BY 4.0 |
| Emissions, 1750–2022        | CEDS (Hoesly et al. 2024)                                                                  | OWID chart `long-run-air-pollution`, indicator 1013701 (SO2) | CC BY 4.0 |
| Years of life lost          | AQLI, Energy Policy Institute at the University of Chicago, Annual Update 2025 (1998–2023) | GitHub `aqli-epic/aqli-update`, bundled                      | CC BY 4.0 |
| Population above thresholds | SatPM V5.GL.06 region summaries                                                            | CSV on the SatPM bucket, bundled                             | CC BY 4.0 |
| Sources of PM2.5 in 2017    | McDuffie et al. 2021, Nature Communications 12:3594, Supplementary Data 1                  | Excel workbook, bundled                                      | CC BY 4.0 |

## Decisions

### 1. AQLI 2025, not 2026

The AQLI repository publishes 2026 files (data to 2024) and says they "should not be treated as a
finalized AQLI release until report is published". The page uses the last finalized release
(2025, data to 2023). Its population-weighted world value is 1.87 years, the 1.9 the producer
publishes. The monthly check reports when 2026 is finalized.

### 2. Three static files, two live charts

OWID republishes PM2.5 and CEDS with country codes, so those are live and covered by the existing
client, snapshots and freshness rules. AQLI's `llpp_who`, the SatPM thresholds and McDuffie are
not republished: they are small, change yearly or never, and are bundled like the waste dataset.
One generator, `scripts/generate-air-quality-data.mjs`, reads local copies of the three source
files plus the OWID place names and writes three JSON files. The retrieval date is an argument, so output is reproducible.

### 3. What is computed here

- World years of life lost: population-weighted mean of `llpp_who` over AQLI places with
  population. AQLI's population is one value per place for every year (LandScan 2023).
- World share above a threshold: mean of the regional shares weighted by the CSV's population for
  that year. Only two thresholds are kept: 5 (the guideline) and 35 µg/m³.
- Source groups: the 20 columns of the workbook are added into 10 groups. Every row adds up to
  99.5–100.4 because of the source's own rounding; nothing is rescaled.
- The model subtracts simulations, which leaves small negative residues in "other" (Kuwait, −1.2). A
  negative group total becomes 0; one below −1.5 fails the generator.

Derived values shown on the page (multiples of the guideline, percent changes, months) are pure
functions in `apps/web/src/lib/airQualityFigures.ts`.

### 4. Payloads

| Endpoint                       | Content                                                                                                               |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `/air-quality/pm25`            | year-aligned `pm25` (1 decimal) per place and World                                                                   |
| `/air-quality/emissions`       | year-aligned `so2`, `nox`, `bc`, `nh3` from 1950, thousand tonnes, 3 significant digits, plus the European Union (27) |
| `/air-quality/life-expectancy` | year-aligned `yearsLost` (2 decimals) and `population` per place and World                                            |
| `/air-quality/exposure`        | year-aligned world shares above 5 and 35 µg/m³                                                                        |
| `/air-quality/sources`         | shares of 10 groups per country and World, 2017                                                                       |

Four pollutants since 1950 keep the emissions payload near 330 kB (118 kB compressed); six since
1900 would be 1.7 MB raw with CO and NMVOC, which need more explanation than the page gives.

### 5. One page, five sections, independent states

`defineSectionedProviderCategoryPage` with five sections. The static endpoints never answer 502
and carry no `stale`, so they are always fresh. A section without data drops only what it feeds:

- no PM2.5: the map, the country card and the change lists are replaced by one unavailable card;
- no years of life lost: the measure toggles disappear and the change lists (which need the
  population threshold) are not rendered;
- no exposure: its sentences are left out.

### 6. Map classes

Cuts are the WHO 2021 guideline (5) and interim targets (10, 15, 25, 35 µg/m³); the class names
are ours. A value exactly on a cut belongs to the lower class ("≤ 5 meets the guideline").
Years of life lost use 0, 0.5, 1, 2 and 3 years, the first class being exactly 0 (human-made
pollution at or below the guideline). Both use the ramp `guideline`: `chart-seq-good-2` followed
by the five heat steps. Validation (OKLab ΔE×100, Machado severity 1.0, normal / protan / deutan /
tritan): green against the nearest of the five heat steps is 23.7 / 10.1 / 11.2 / 26.7 in light
mode and 18.7 / 9.8 / 12.9 / 21.4 in dark mode (target 8); against no-data 23.1 or more.

### 7. Playback

A play/pause button next to the slider advances one year every 700 ms, restarts from the first
year when pressed at the last, stops at the end, when the slider moves or the measure changes. It
never starts by itself. The status announcement is silent while playing and speaks when it stops.
ECharts honours reduced motion through the existing wrapper; the recolouring has no animation.

### 8. Shared selection

`CountryExplorer` accepts optional `code` / `onCodeChange`. The map and the country card live in
one client component that owns the selected code (World by default). World is not drawn on the
map, so nothing is highlighted until a country is chosen.

### 9. Lists as HTML

The two change lists are server-rendered ordered lists, not charts: five rows of "name, from,
to, percent" are clearer as text and need no table equivalent.

## Risks

- **OWID changes a chart.** Units and World are checked on every fetch; a mismatch is a provider
  error and the snapshot is served.
- **SatPM and AQLI use different versions** of the same satellite series (V5.GL.06 and the one
  before) and AQLI removes dust and sea salt. The page never divides or compares one by the other
  and says that years of life lost count only pollution from human activity.
- **"Islands" is a claim about geography.** The clause is printed only when every place that meets
  the guideline is in a fixed list of islands.
- **Hong Kong and Macao** have no AQLI row (they are inside China there): they are on the map but
  not in the change lists and have no years-of-life series.
