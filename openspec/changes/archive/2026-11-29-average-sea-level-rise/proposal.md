## Why

The sea level rise of the ocean health page subtracts the first observation from the latest one, so the headline depends on the noise of two individual measurements.

## What Changes

- The rise is the difference between the averages of the first and the last complete calendar years of the record. A year is complete when it has at least one observation in each of its 12 months, from any mission.
- The key figure and the sentence of the sea level section name those two years instead of two dates. Without two complete years both are left out; the published trend, the chart and the end note do not change.

With the NOAA file as published today the rise goes from 103 mm (Dec 1992 to Feb 2025) to 101 mm (1993 to 2024). The headline stays at +10 cm.

## Impact

- Web only: `lib/oceanHealthKeyFigures.ts`, `OceanKeyFigures`, `OceanSeaLevelSection`, unit and E2E tests, `docs/design-system.md`, `ROADMAP.md`.
- Spec: `ocean-health-page`.
