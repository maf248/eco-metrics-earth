# Proposal

## Why

Glacier Melting is one of the three categories that are still a "coming soon" placeholder. It
is a headline climate story with three good open sources that answer the questions people ask:
how much ice have glaciers lost, where, over what record, and what is happening to the sea ice at
the poles right now.

Every source was checked at its origin on 2 December 2026 (see `design.md`, Context).

## Goals

- Make `/glacier-melting/` a live category with real data from three providers, in this order:
  - an intro sentence and a key figures panel (numbers only);
  - **Global glacier loss** (GlaMBIE, bundled): annual mass change in gigatonnes, 2000 to 2023,
    with a by-year / cumulative toggle and the sea level equivalent;
  - **Glacier regions** (GlaMBIE, bundled): a ranking of the 19 glacier regions by thickness
    (metres of water equivalent) or mass (gigatonnes);
  - **Long record** (WGMS reference glaciers, live): the cumulative thickness change since 1970;
  - **Sea ice** (NSIDC Sea Ice Index, live): a daily multi-year overlay chart per hemisphere and
    each year's minimum and maximum extent since 1979.
- Reuse the patterns of the ocean health page (sections with their own provider state, key
  figures from each section's payload, overlay chart, date-keyed table, `Dataset` JSON-LD) and of
  the air quality and waste pages (static datasets committed to the repo, with a repeatable
  generator).
- Make the category live everywhere: home card, sitemap (with data dates), indexable page,
  skeleton, metadata, `/data-sources/` entries, dependency health indicators.
- Honour every license: GlaMBIE and WGMS are "open access under requirement of correct
  citation", which the WGMS data policy (`https://wgms.ch/data_policy/`) states corresponds to
  CC BY 4.0, so each full citation and DOI is served by the API and shown with its data, on the page
  and on `/data-sources/`.

## Non-Goals

- **No Greenland or Antarctic ice sheets.** OWID's ice sheet mass balance series ends in 2020 and
  NASA GRACE needs an Earthdata login. The "Greenland periphery" and "Antarctic and subantarctic"
  rows are glaciers around the ice sheets; the page says so.
- **No OWID / EPA US reference glaciers.** US-only, ends in 2019, and the slug cited in
  `docs/data-sources/glacier-melting.md` is dead. WGMS reference glaciers cover the world.
- **No WGMS Fluctuations of Glaciers per-glacier database** (39 MB) and **no GLIMS polygons**: a
  per-glacier explorer and a glacier map are a different product.
- **No NSIDC WMS / map services and no sea ice maps.** Extent numbers only.
- **No choropleth map.** Glacier data is by glacier region, not by country, and the world
  geometry of the site is by country.
- **No OWID snow cover** and no other snow, permafrost or ice-sheet series.
- **No analogies in the key figures** (no "buildings", no "times Greenland"): numbers, period,
  method and source only.
- **No WGMS values before 1970.** WGMS itself warns that earlier values need caution (5 glaciers
  in 1950, 35 in 1970); the API serves 1970 onward.
- **No automatic refresh of the GlaMBIE files.** The dataset is a versioned release that will not
  be updated; a person regenerates it if a new release appears. No monthly source-check workflow.
- **No new color token.** The page uses existing chart tokens.
- **No new global-site copy change.** The shared site description is not edited here.

## What Changes

- Four read-only endpoints under `/api/v1/glacier-melting/`: `global-mass-change` and `regions`
  (static, GlaMBIE), `reference-glaciers` (live, WGMS) and `sea-ice` (live, NSIDC). Each live
  endpoint has its own envelope, `meta.source`, snapshot key and `502`.
- Two new provider modules, `providers/wgms` and `providers/nsidc` (cached client, pure parser,
  status class declaring its catalog entry), and two new `HEAD` indicators in
  `GET /api/v1/health/dependencies`.
- A repeatable generator for the bundled GlaMBIE dataset (`npm run data:glacier-melting`).
- Shared wire types in `packages/shared/src/lib/glacier-melting.ts`.
- The page content (sections, key figures, charts, tables, `Dataset` JSON-LD), the registry
  entry, the skeleton, the home card summary and the metadata (title override
  "Glacier Melting & Sea Ice Data", live description).
- E2E fixtures and routes for the two new live providers.
- Docs: `docs/design-system.md` conventions, `docs/data-sources/glacier-melting.md` (dead slug
  removed, GlaMBIE and `mb_ref.csv` added), `AGENTS.md`, READMEs, `ROADMAP.md` (10 of 12
  categories with data).
- Tests and specs that name `glacier-melting` as the placeholder example use `plastic-pollution`
  (`reforestation` stays the placeholder used everywhere else).

## Capabilities

### New Capabilities

- `glacier-melting-api`: the four endpoints, the bundled dataset and its generator, catalog
  entries.
- `glacier-melting-page`: the content of the Glacier Melting page.
- `wgms-provider`: client, parser, catalog entry and health check for `mb_ref.csv`.
- `nsidc-provider`: client, parser, catalog entry and health check for the Sea Ice Index CSVs.

### Modified Capabilities

- `sitemap`, `page-metadata`, `category-page-registry`, `static-category-pages`, `home-page`:
  one more live category (10 live, 2 placeholders), the live description and the title override.
- `health-module`: two more dependency indicators (seven providers).
- `provider-snapshot-fallback`: two new snapshot keys.
- `shared-types`: the glacier melting wire types.
- `presentation-docs`: the conventions of the page and the doc updates.

## Impact

- `packages/shared/src/lib/glacier-melting.ts` (+ export, README).
- `apps/api`: `modules/glacier-melting/` with one committed JSON file, `modules/providers/wgms/`,
  `modules/providers/nsidc/`, two health indicators, config (`WGMS_BASE_URL`,
  `WGMS_CACHE_TTL_SECONDS`, `NSIDC_BASE_URL`, `NSIDC_CACHE_TTL_SECONDS`), publishers, `AppModule`.
  No new dependency.
- `scripts/` generator and its pure transform (with tests); webpack asset copy of the JSON.
- `apps/web`: `components/glacier-melting/`, `lib/glacierMelting*.ts` and chart option builders,
  registry, skeleton, metadata, home summary, E2E spec and fixtures.
- Docs: design system, data source doc, AGENTS.md, READMEs, ROADMAP.md, `.env.example`.
- No Postman change: the collections catalog third-party APIs, not this API.
