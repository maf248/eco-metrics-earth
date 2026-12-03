# Tasks

Read `proposal.md` and `design.md` first. Every task names the spec it verifies. Run only the
tests a task affects while working (`AGENTS.md`, "Local test runs"); the full gates are in
section 11.

## 1. Shared

- [x] 1.1 `packages/shared/src/lib/glacier-melting.ts`: wire types, `GLACIER_GT_PER_MM_SEA_LEVEL` (362), `ICE_TO_WATER_RATIO` (0.9), `SEA_ICE_HEMISPHERE_IDS`, English doc comments; export from `packages/shared/src/index.ts`; tests (`shared-types`: types, constants, nulls). Update `packages/shared/README.md`.

## 2. Bundled GlaMBIE dataset

- [x] 2.1 `scripts/lib/glacier-melting-source.mjs` (DOI, release date, file names, region table with numbers and slugs) and `scripts/lib/glacier-melting-transform.mjs` (pure) with `.d.mts`; unit tests in `apps/api/__tests__/scripts/` for the rules of `glacier-melting-api` ("repeatable script": 24 rows, finite numbers, region column, unknown file, regions add up to the global within 0.01 Gt, same input gives same bytes).
- [x] 2.2 `scripts/generate-glacier-melting-data.mjs` and the npm script `data:glacier-melting` (`<folder> --retrieved YYYY-MM-DD`); download the GlaMBIE zip once, extract the `calendar_years` folder outside the repo and generate `apps/api/src/modules/glacier-melting/data/glacier-melting-glambie.json`; commit the file.
- [x] 2.3 Add the scripts the new tests read to the API project's `test` target `inputs` (`apps/api/package.json`, keep the existing `nx.json` entries) and the data file to the webpack asset copy (`apps/api/webpack.config.js`), as `air-quality` did.

## 3. API: providers

- [x] 3.1 Config: `WGMS_BASE_URL` (default `https://wgms.ch/data/faq`), `WGMS_CACHE_TTL_SECONDS` (604800, 3600-2592000), `NSIDC_BASE_URL` (default `https://noaadata.apps.nsidc.org/NOAA/G02135`), `NSIDC_CACHE_TTL_SECONDS` (21600, 3600-604800) in the env schema and `AppConfigService`; `.env.example`; env docs tables in `README.md` and `apps/api/README.md` (the env docs test must pass).
- [x] 3.2 Publishers `WGMS_PUBLISHER` and `NSIDC_PUBLISHER` in `common/publishers/publishers.ts`.
- [x] 3.3 `providers/wgms/`: constants (file name, publisher, origin with the FoG version citation and `doi:10.5904/wgms-fog-2026-02-10`, WGMS policy license URL), pure `wgms.parser.ts`, `WgmsClient` (cached, copy, no query string), `WgmsStatus` (`@DataSourceContributor()`, `retrieval` basis), module. Verify the rules of `wgms-provider` with fixtures captured once from `https://wgms.ch/data/faq/mb_ref.csv` (`apps/api/__tests__/fixtures/`).
- [x] 3.4 `providers/nsidc/`: constants (the four paths, publisher, origin; copy the Sea Ice Index v4 citation and DOI from the NSIDC G02135 page), pure `nsidc.parser.ts` (daily and climatology), `NsidcClient` (four parallel reads, all or nothing, cached, copy), `NsidcStatus`, module. Verify the rules of `nsidc-provider` with trimmed fixtures captured once from the exact URLs: the first rows (quoted source list with commas), the every-other-day years, the 1987-1988 gap, a row with `Missing` above zero, a `-9999` row built in the test, the last rows, both climatology files whole.
- [x] 3.5 Check the leap-year alignment of the climatology `DOY` against NSIDC's documentation and the data (design, Decision 3) and record the result in a code comment and in `docs/data-sources/glacier-melting.md`. (code comment done in `sea-ice.service.ts`; the docs part is done in task 6.1)
- [x] 3.6 `health/wgms.health-indicator.ts` and `health/nsidc.health-indicator.ts`; register both in `HealthModule` and `DependenciesHealthController` (`wgms`, `nsidc`, Swagger example with seven keys); tests of the `health-module` delta scenarios (all up, one down, `HEAD`, 3000 ms, liveness untouched).

## 3b. API: module

- [x] 3.7 `modules/glacier-melting/`: `glacier-melting.constants.ts` (category, snapshot keys `glacier-melting-reference-glaciers` and `glacier-melting-sea-ice`, the 19 region numbers and names, 90-day window, 366 slots, the September rule of at least 14 values), static datasets service (validation, boot failure on a missing or malformed file, catalog dataset entry `glacier-melting-glambie` with both citations and the license `Open access with citation, CC BY 4.0 per the WGMS data policy` and URL `https://wgms.ch/data_policy/`), reference glaciers service and sea ice service with pure exported builders (`buildReferenceGlaciersData`, `buildSeaIceData`: complete-year rule, September mean, record, recent days, 366-slot alignment, no interpolation), controller with `@ApiOkResponse` / `@ApiBadGatewayResponse`, module imported in `AppModule`.
- [x] 3.8 API tests for every scenario of `glacier-melting-api` and `provider-snapshot-fallback` (healthy, stale snapshot per section, `502` per section, partial NSIDC failure, changed WGMS header, complete years, 31 December year, September means 7.05 and 4.81 on the real fixtures, record 2012 / 2023, catalog entries, no network, stub `SnapshotStore`); update `app.module.test.ts` and the data sources catalog tests.

## 4. Web foundation

- [x] 4.1 `lib/glacierMelting.ts` (`server-only`): the four reads through `fetchProviderPayloadFromBff` with shape guards (`payloadGuards.ts` helpers), `GlacierMeltingPayload` types; tests with valid and invalid shapes.
- [x] 4.2 Pure derivations with tests: `lib/glacierMeltingKeyFigures.ts` (the three figures, the intro sentence ("from {startYear} to {endYear}" from the payload), rounding to two significant figures, the 10-September window comparison (`SEA_ICE_COMPARISON_WINDOW_YEARS`, omitted below 2 × 10 Septembers, intro and figure from one function), half-period means of the 24-year period), `lib/glacierRegions.ts` (totals, sort, rank), `lib/seaIce.ts` (September window change, highlighted years, complete-year note). Verify the figure and intro scenarios of `glacier-melting-page` with the numbers of the real fixtures (31 m, 28 m w.e., 6,542 Gt, 18 mm, 231 / 314, -36%, 6,500, "36% smaller than in 1979–1988").
- [x] 4.2b Find the confidence level of GlaMBIE's `combined_gt_errors` (the dataset info files do not define it) in the Nature paper (doi:10.1038/s41586-024-08545-z) or the GlaMBIE documentation; the global table header and tooltip name it ("± uncertainty (95% CI)" or "(1σ)" as verified), never just "error"; pin it in a component test.
- [x] 4.3 Chart option builders (pure, no colors, own `aria.label.description`, `null` as a gap): `glacierMassChartOption.ts` (bars and cumulative area), `glacierRegionsChartOption.ts` (sorted horizontal bars, loss as a positive length), `referenceGlaciersChartOption.ts` (cumulative line with labelled zero line), `seaIceDailyChartOption.ts` (overlay, reuse the muted role and legend helpers of `oceanSstDailyChartOption.ts`, zero baseline, `connectNulls` on muted lines only), `seaIceExtremesChartOption.ts`; tests per builder for the option scenarios (zero baselines, highlighted years 2026 and 2012 / 2023, one line when the record is in the latest year, tooltips with U+2212, sea level in mm).
- [x] 4.4 `lib/glacierMeltingStructuredData.ts`: one `Dataset` from the shown sections with `buildMultiProviderDatasetJsonLd`, `buildProviderWork`, `buildOriginWork`; tests (all sections, one section missing, none, license URLs, every `isBasedOn` a `CreativeWork`).

## 5. Web page

- [x] 5.1 Read `docs/design-system.md` in full before building components (UI-bearing change). `components/glacier-melting/`: `GlacierSection` (card with `<h2>` and `ProviderBackedContent`, nothing for a failed state), `GlacierKeyFigures` (three figures, panel hidden when none), `GlacierMeltingContent` (intro, panel, four sections, JSON-LD).
- [x] 5.2 Sections 1 and 2: `GlobalMassSection` + client chart with the By year / Cumulative `MeasureToggle` (`chartKey`, live region), `YearDataTable` with the six columns and the uncertainty sentence; `GlacierRegionsSection` + client chart and sortable ranking table (`SortHeader`, `aria-sort`, rank), the ice-sheet note and the area caveat. The first chart is not deferred; the regions chart uses `RenderWhenVisible`.
- [x] 5.3 Sections 3 and 4: `ReferenceGlaciersSection` (chart, conversion sentence, sample-size caveat from the payload, `YearDataTable`); `SeaIceSection` + client `SeaIceExplorer` owning the hemisphere (Arctic default, remount key, live region), overlay chart, key sentence, 90-day `RowDataTable` with the note, extremes chart with the complete-year note, `YearDataTable`. Citations next to each section's data (`DataAttribution`, `OriginCredit`). Component tests for every scenario of `glacier-melting-page` (toggles, sort, unavailable / stale / failed states, missing section leaves out its figure, clause and Dataset).
- [x] 5.4 Registry: add `glacier-melting` to `CATEGORY_PAGES` with `defineSectionedProviderCategoryPage` (`globalMass`, `regions`, `referenceGlaciers`, `seaIce`; `seaIce` freshness `{ silentDays: 2, noticeDays: 30 }` and `dataDate` the payload's `latestDate`; WGMS `dataDate` the 31 December of `endYear`; provider name constants mirroring the API publishers); update `categoryPages.test.tsx` (ten categories, `lastModified`).
- [x] 5.5 `CATEGORY_SKELETONS['glacier-melting']` in `categorySkeletons.ts` (intro, three figures, first card with toggle, chart and table; sample copy as in the other skeletons) and the home card summary in `LIVE_CATEGORY_SUMMARIES` (at most 120 characters, names glaciers and sea ice); the sync tests must pass.
- [x] 5.6 `categoryMetadata.ts`: replace the placeholder description with "Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC." (151 characters) and add the title override "Glacier Melting & Sea Ice Data"; update `categoryMetadata.test.ts` (2 placeholders, live description, title override), `liveCategories.test.ts`, the `[category]` page tests (`generateStaticParams` now 2, the placeholder title and snapshot tests that used `glacier-melting` move to `plastic-pollution`) and the home page snapshot (new card between `co2-emissions` and `energy-sources`).

## 6. Docs and tooling that name placeholders

- [x] 6.1 `docs/data-sources/glacier-melting.md` rewritten per `presentation-docs` (quote the WGMS data policy sentence, URL https://wgms.ch/data_policy/ and verification date 2026-12-02; dead slug removed, GlaMBIE and `mb_ref.csv` added, rights wording, discarded sources with reasons, leap-year check result, citation verification date).
- [x] 6.2 `docs/design-system.md`: the "Glacier melting page" conventions subsection and the multi-provider mentions (`presentation-docs`).
- [x] 6.3 `ROADMAP.md` (glacier-melting row, "real data" 10 of 12, glacier-melting no longer pending; no ID added or renumbered), `AGENTS.md` (structure tree, dependencies health line, generator script, fixture-server note), `README.md`, `apps/api/README.md`, `apps/web/README.md`. The `.github` workflows are unchanged (no monthly check, see proposal).

## 7. E2E fixtures and specs

- [x] 7.1 Fixtures `apps/web/e2e/fixtures/wgms/` and `apps/web/e2e/fixtures/nsidc/` (trimmed captures with a README of URLs, capture date and hand edits, as `fixtures/noaa-lsa/`); routes `/wgms/...` and `/nsidc/...` in `utils/owid-fixture-server.ts` (HEAD like GET); `E2E_WGMS_BASE_URL` and `E2E_NSIDC_BASE_URL` in `utils/api-env.ts`; pass `WGMS_BASE_URL` and `NSIDC_BASE_URL` to the API in `run-dev-servers.ts`.
- [x] 7.2 `e2e/glacier-melting.spec.ts` for the E2E scenarios of `glacier-melting-page` (heading, intro, figures, four sections, ranking sort, both toggles, 90-day table, metadata, Dataset, sitemap entry, axe in both themes); tag only render / overflow / main-control checks `@smoke`.
- [x] 7.3 Update `e2e/utils/pages.ts` (live list in navigation order with `glacier-melting` after `co2-emissions`, the live description sample and the title override), `e2e/seo.spec.ts`, `e2e/a11y.spec.ts`, `e2e/data-sources.spec.ts` and `e2e/api-health.spec.ts` (seven dependency keys); in `e2e/category-navigation.spec.ts` the three places that use `Glacier Melting` as the placeholder destination use `Plastic Pollution`.
- [x] 7.4 `e2e/global-setup.ts` warms every page of `LIVE_CATEGORY_SLUGS`, so `/glacier-melting/` is warmed by 7.3; confirm it, and that the cold render of the page inside the warm-up stays best effort.

## 8. Specs and archive hygiene

- [x] 8.1 `npx openspec validate add-glacier-melting-module` passes (long-requirement warnings are accepted, as in the archived changes) before implementation starts and again at the end; at archive time use `npx openspec archive add-glacier-melting-module --yes` (merge, never copy the delta over the canonical specs).

## 9. Real-provider verification (manual, once)

- [x] 9.1 Against the real providers, from a dev API: the four endpoints answer `200`; `GET /api/v1/health/dependencies` lists seven `up`; the `sea-ice` load fits the 7 s snapshot budget (measure it cold; if not, report before changing any limit); the WGMS bare URL still answers; compare the key figure numbers with those in the design (31 m, 6,542 Gt, 18 mm, -36%).

## 10. Visual and mobile review

- [x] 10.1 Review `/glacier-melting/` in both themes at desktop and at 360 px: three key figures fit (a three-column row from `lg`, stacked below), only the first chart renders eagerly, the toggles keep 44 px targets, the overlay chart's legend wraps, the sticky heads and bleeding table regions behave as in the other pages, and nothing above the fold moves when the skeleton is replaced.

## 11. Validation

- [x] 11.1 `npm run lint`, `npm run build`, the full `npm run test` (coverage thresholds enforced), the scoped E2E of every changed spec with `--skipNxCache` (the API changed) and the `@smoke` tests of `glacier-melting.spec.ts` in every project; then the reviewer audit against `docs/design-system.md`. No commit and no push without the user's approval.
