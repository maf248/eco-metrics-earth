# Proposal: label-year-axis-ends

## Why

Every annual chart builds its x axis with `buildYearAxis`, which labels and ticks decade years
only. When a series starts or ends between decades, its first or last year has no label: a CO2
series that ends in 2024 shows 2020 as its last label, so the reader loses where the data stops.

## Goals

- One shared helper for every annual category axis that always labels and ticks the first and the
  last year, keeps a label every `step` years (10 by default) in between, and drops an
  intermediate label that would sit closer to an end than half a step, or than an eighth of the
  range on long ranges, so labels never collide (1990, 2000, 2010, 2019; not 2020 beside 2019).
- Every chart that uses the year axis gets the new behavior: CO2, global temperature (per country
  and the long-run global series), energy mix, air pollution trend and emissions, forest area, tree
  cover loss, ocean heat content, sea surface temperature anomaly, glacier mass change, reference
  glaciers, sea ice extremes and the Living Planet Index. Future annual charts use the same helper.

## Non-Goals

- No change to the data, series, tooltips, tables, colors or chart heights.
- No change to date-keyed (daily or monthly) axes: only year-range category axes.
- No change to the year slider of the maps.

## What Changes

- `apps/web/src/lib/yearAxis.ts`: `buildYearAxis(range, step = 10)` labels both ends, with
  `showMinLabel` and `showMaxLabel` so ECharts' overlap guard hides a neighbour of an end rather
  than the end; the decade-only rule (`isDecadeYear`) is removed.
- The tree cover loss and glacier mass builders, which had their own five-year label rule, call
  the helper with a step of 5. The other builders keep calling it unchanged.
- `docs/design-system.md`: chart rule 13, the year axis rule.
- Spec: `chart-foundation` (the year axis requirement).

## Capabilities

### Modified Capabilities

- `chart-foundation`: "Year axes label decades only" is replaced by "Year axes label both ends and
  every decade".

## Impact

- `apps/web/src/lib/yearAxis.ts` and its test; `treeCoverLossChartOption.ts` and
  `glacierMassChartOption.ts`; one CO2 builder test. The other option builders change only through
  the helper.
- `docs/design-system.md`.
