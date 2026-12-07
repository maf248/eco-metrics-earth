# Proposal

## Why

`reforestation` is the last category that is still a "coming soon" placeholder. The question it
answers is different from `deforestation` (how much forest is lost): how much forest is planted
or regrows, which countries are expanding theirs, how far restoration pledges have got, and what
satellites say about tree cover and mangroves. Official and satellite sources disagree on
purpose, and the page says so.

Every source was checked at its origin on 5 and 6 December 2026 (see `design.md`, Context).

## Goals

- Make `/reforestation/` a live category: an intro, a key figures strip and five blocks, in this
  order, each section with its own provider state:
  1. **Planted vs natural** (FAOSTAT, live): stacked area 1990 to 2025, naturally regenerating
     forest under planted forest, `Million hectares | % of forest` toggle, World by default, own
     country selector. Opens the page. Carries the cited Lewis et al. 2019 figure.
  2. **Forest expansion by country** (FAO FRA 2025 table 1d through OWID, live): top 15
     countries by expansion for a chosen period (afforestation vs natural expansion), and for a
     chosen country the per-period columns with its deforestation alongside. Own selectors.
     Links to the deforestation page. No world total from OWID.
  3. **Pledges and potential** (bundled, cited): 252 Mha documented of about 1,000 Mha pledged
     with the 350 Mha Bonn Challenge marker, a sentence on China's share, cards for the
     regeneration potential, the forest carbon sink and recovery speed, plus the **satellite
     view** (Potapov et al. net tree cover change 2000 to 2020, bundled): a ranking highlighting
     the 43 countries with a net gain (at least 100,000 ha of tree cover in 2000, positive net change,
     computed from the dataset) as a contrast with the official numbers.
  4. **Mangroves** (Global Mangrove Watch v4.1.12, bundled): extent line 1985 to
     2025 plus diverging yearly gain and loss bars, World by default, own selector with every
     country with data, and a restorable-area card.
  5. **Closing line** with the Crowther et al. 2015 tree count.
- Key figures strip (4): expansion vs deforestation (cited FRA), planted forest since 1990 (live,
  derived), documented restoration vs pledges (cited UNEP/FAO/CBD), the forest net sink (cited Harris).
- Make the category live everywhere: home card, sitemap with data date, indexable page,
  skeleton, metadata, `/data-sources/` entries, health indicators, cross-links with
  `deforestation` in both directions.
- Retire the last placeholder cleanly: with no category left without data, every place that used
  `reforestation` as "the placeholder" is moved to a test double or a live example, and
  `generateStaticParams` keeps returning one param (see `design.md`, Decision 11).

## Non-Goals

- **No OWID World row as a global figure.** For FRA table 1d it is the sum of reporting countries
  only (117 to 134 countries). Global headline numbers are the cited FRA 2025 figures.
- **No FAOSTAT Primary Forest** (the 2025 jump is a reporting artefact) and no use of the
  `Forest land` item as a chart series (only as a World consistency check).
- **No tree counters, project registries or planting pledges by company** (Plant-for-the-Planet,
  Restor), **no Bastin et al. 2019 potential**, **no GFW or JRC raster datasets**: see
  `docs/data-sources/reforestation.md` (Discarded).
- **No map.** Every section is by country or by period, but a restoration or expansion map is
  not requested; the ranking and the selectors answer the question.
- **No live Global Mangrove Watch access and no GMW provider module.** A measurement showed the
  Mangrove Atlas backend cannot serve a country selector inside the 7 s load budget, so the data
  is bundled.
- **No per-country restoration potential for mangroves** and no GMW protected-area (`wdpa`)
  locations. The restorable-area card is for the World only.
- **No automatic refresh of the Potapov dataset** (closed, 2000 to 2020) and no monthly source
  check workflow for it. The cited figures are reviewed by hand when the page is reviewed.
- **No GFW key in the app.** `GFW_API_KEY` is read by the generator script from the environment only, supplied by the user from a local file outside the repo, never seen by agents or printed;
  it is not an app environment variable, not a CI secret and never committed.
- **No new color token** (existing categorical and divergent tokens only) and **no new
  dependency in `apps/web`**.
- **No client-side fetching.** Every section is server-rendered from the BFF; the selectors only
  change component state.
- **No removal of the placeholder rendering path.** The "coming soon" branch stays in code for
  future categories; it is covered by unit tests with a test double.
- No change to `CHANGELOG.md` (release tooling) and no Postman collection for the new
  third-party APIs, except the three new OWID charts as the deforestation change did.

## What Changes

- Four read-only endpoints under `/api/v1/reforestation/`: `forest-composition` (FAOSTAT, live),
  `forest-expansion` (OWID, live), `mangroves` and `restoration` (both bundled and always
  fresh: GMW series, cited figures and the Potapov dataset). Each live endpoint has its own
  envelope, `meta.source`, snapshot key and `502`; the bundled ones never fail.
- One new provider module, `providers/faostat` (cached client, pure parser, status class
  declaring its catalog entry), and one new `HEAD` indicator in `GET /api/v1/health/dependencies`.
- One new pinned runtime dependency in `apps/api` (`fflate`, for the FAOSTAT zip), **to be
  approved with this spec**.
- A generator for the bundled Potapov dataset (`npm run data:reforestation`) and one for the
  bundled mangroves dataset (`npm run data:mangroves`, no key), plus a monthly check workflow that
  opens an issue when GMW publishes a new version.
- Shared wire types in `packages/shared/src/lib/reforestation.ts`.
- The page content, registry entry, skeleton, home summary, metadata (title override, live
  description), `Dataset` JSON-LD, cross-links, and design-system conventions.
- E2E fixtures and a route for FAOSTAT, the OWID fixture CSVs, a new spec.
- The category-without-data examples in unit and E2E tests, and the static params, adapted to a
  site with no placeholder.

## Capabilities

### New Capabilities

- `reforestation-api`: the four endpoints, bundled files and generator, OWID registration,
  catalog entries, configuration.
- `reforestation-page`: the content of the Reforestation page.
- `faostat-provider`: client, zip reader, parser, catalog entry and health check.

### Modified Capabilities

- `sitemap`, `page-metadata`, `category-page-registry`, `static-category-pages`, `home-page`,
  `dataset-structured-data`, `category-navigation-loading`, `chart-foundation`: twelve live
  categories, no placeholder, the live description and the title override.
- `health-module`: one more dependency indicator, FAOSTAT (eight providers).
- `provider-snapshot-fallback`: two new snapshot keys.
- `shared-types`: the reforestation wire types.
- `deforestation-page`: a link to reforestation.
- `plastic-pollution-page`, `glacier-melting-page`: their E2E requirement no longer names a
  placeholder destination.
- `presentation-docs`: the page conventions and the doc updates.

## Impact

- `packages/shared/src/lib/reforestation.ts` (+ export, README).
- `apps/api`: `modules/reforestation/` (three committed JSON files), `modules/providers/faostat/`,
  one health indicator, config
  (`FAOSTAT_BULK_BASE_URL`, `FAOSTAT_CACHE_TTL_SECONDS`), publishers, `AppModule`, webpack asset copy,
  `package.json` (`fflate`), lockfile.
- `scripts/` two generators, their pure transforms and source identities, the mangrove source
  check, and `.github/workflows/mangrove-data-check.yml` (with tests).
- `apps/web`: `components/reforestation/`, `lib/reforestation*.ts` and chart option builders,
  registry, skeleton, metadata, home summary, E2E spec, fixtures and fixture routes, and the
  test and spec adaptations listed in `tasks.md` section 10.
- Docs: design system, `docs/data-sources/reforestation.md` and `deforestation.md`,
  `docs/architecture.md`, `AGENTS.md`, READMEs, `.env.example`, `ROADMAP.md`.
