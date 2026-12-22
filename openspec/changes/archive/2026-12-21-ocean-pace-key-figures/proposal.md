# Proposal

## Why

The key figures of the ocean health page say how much the sea has risen, but not that it is rising faster, and say nothing about ocean heat, although the page already loads the data for both.

## What Changes

- New key figure **Sea level is rising faster**: the average rise per year in the first and in the last ten complete years of the record (2.7 → 3.7, in mm per year), and the acceleration in plain words ("Each year the sea rises about 0.08 mm faster than the year before").
- New key figure **Ocean heat is building up faster**: how many times as fast the ocean has gained heat since 2005 as before ("Over 2×"), and the year with the most heat on record. No joules or zettajoules in the panel.
- The panel grows from four to six figures, in the order SST, warming, ocean heat, sea level rise, sea level pace, acidity.
- One short sentence with the same message in the sea level section and in the ocean heat section.
- Each new figure and its sentence are left out when the data do not support the claim.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ocean-health-page`: two new key figures, the panel order, their method notes and one sentence in two sections.

## Non-Goals

- No new provider: replacing the sea level source is evaluated separately.
- No change to the API, the shared types, the charts or the tables.
- No energy comparisons (bombs, world energy use).

## Impact

- Web only: `lib/oceanHealthKeyFigures.ts`, `OceanKeyFigures`, `OceanSeaLevelSection`, `OceanHeatContentSection`, the loading skeleton, unit and E2E tests.
- The E2E sea level fixture gets the complete NOAA file (39 KB): the trimmed one has only five complete years.
- Docs: `docs/design-system.md`, `docs/data-sources/ocean-health.md`, `ROADMAP.md`.
