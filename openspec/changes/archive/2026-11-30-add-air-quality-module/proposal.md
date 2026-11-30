# Proposal

## Why

Air Quality is one of the four categories that are still a "coming soon" placeholder, and one of
the most searched. Open, commercial-safe data answers the questions people ask about it: how
clean is the air where I live, is it getting better or worse, what does it cost in years of life,
which countries improved, what worked and where the pollution comes from.

## What Changes

- Five read-only endpoints under `/api/v1/air-quality/`: PM2.5 by country (live, Our World in
  Data from SatPM), emissions of air pollutants by country (live, Our World in Data from CEDS),
  and three static datasets bundled with the API: years of life lost (AQLI), the share of the
  world's population above PM2.5 thresholds (SatPM) and the sources of PM2.5 (McDuffie et al.).
- The Air Quality page gets live content:
  - Key figures in plain words, with what PM2.5 is.
  - "How clean is the air?": a world map from 1998 with a year slider, a play button, a toggle
    between PM2.5 and years of life lost, six classes relative to the World Health Organization
    (WHO) guideline and a ranking table.
  - "Your country over time": the selected country against the world and the guideline.
    Selecting a country on the map selects it here too.
  - "Who cleaned up and who got worse": the largest changes since 1998.
  - "What worked": sulfur dioxide and three other pollutants since 1950.
  - "Where does it come from?": PM2.5 by source, per country.
- A repeatable generator for the static datasets and a monthly check of their sources.
- The category becomes live everywhere: home card, sitemap, indexable page, skeleton, metadata.
- Tests and specs that used `air-quality` as the placeholder example use `reforestation`.

## Non-Goals

- No real-time or city-level air quality index: no commercial-safe keyless source exists.
- No deaths attributed to pollution (IHME/GBD is non-commercial), no WHO city database, no
  indoor pollution, no ozone or NO2 exposure maps.
- No greenhouse gases: they get their own category. The page only links the two subjects.
- No automatic refresh of the static datasets: the check opens an issue, a person regenerates.
- No new color token: the map reuses validated tokens in a new ramp.

## Capabilities

### New Capabilities

- `air-quality-api`: endpoints, datasets, generation, source check and catalog entries.
- `air-quality-page`: the content of the Air Quality page.

### Modified Capabilities

- `static-category-pages`, `category-page-registry`, `page-metadata`, `sitemap`,
  `category-navigation-loading`, `chart-foundation`, `e2e-server-readiness`: one more live
  category; placeholder examples use `reforestation`.
- `country-explorer`: the selection can be controlled by the caller.
- `chart-foundation`: a `guideline` ramp and a year playback control.
- `provider-snapshot-fallback`: two new snapshot keys.
- `presentation-docs`: the conventions of the page are recorded.

## Impact

- `packages/shared/src/lib/air-quality.ts`.
- `apps/api/src/modules/air-quality/` with three committed JSON files, `scripts/`, a GitHub
  workflow, no new dependency and no new environment variable.
- `apps/web`: `components/air-quality/`, `lib/airQuality*.ts`, registry, skeleton, metadata.
- E2E fixtures for two OWID charts and two indicators.
- Docs: design system, data source doc, AGENTS.md, READMEs, ROADMAP.md.
