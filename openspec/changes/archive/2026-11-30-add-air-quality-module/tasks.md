# Tasks

## 1. Shared

- [x] 1.1 `packages/shared/src/lib/air-quality.ts`: wire types, `WHO_PM25_GUIDELINE`, pollutant and source group ids; export; tests.

## 2. Static datasets

- [x] 2.1 `scripts/lib/air-quality-source.mjs` (identities, change detection) and `air-quality-transform.mjs` (pure transform) with `.d.mts`; tests.
- [x] 2.2 `scripts/generate-air-quality-data.mjs`, npm script `data:air-quality`, three generated JSON files.
- [x] 2.3 `scripts/check-air-quality-source.mjs` and `.github/workflows/air-quality-data-check.yml`.
- [x] 2.4 Project `test` inputs for the script files.

## 3. API

- [x] 3.1 Constants, PM2.5 and emissions services and pure builders.
- [x] 3.2 Static datasets service with validation and catalog contributions; webpack assets.
- [x] 3.3 Controller, module, AppModule; tests (builders, datasets, endpoints, snapshots, catalog).

## 4. Web foundation

- [x] 4.1 `guideline` ramp, controlled `CountryExplorer`, `YearSlider` playback and `useYearPlayback`; tests.
- [x] 4.2 Loaders and guards (`lib/airQuality.ts`), pure figures (`lib/airQualityFigures.ts`), chart options, structured data; tests.

## 5. Web page

- [x] 5.1 Key figures, map card with ranking, country card.
- [x] 5.2 Change lists, emissions card, sources card, methodology.
- [x] 5.3 Registry, skeleton, metadata, summary; component tests.

## 6. Placeholder example moves to `reforestation`

- [x] 6.1 Unit and E2E tests, Playwright readiness URL and warmed pages.

## 7. E2E

- [x] 7.1 OWID fixtures and routes.
- [x] 7.2 `air-quality.spec.ts`, accessibility, SEO and data sources specs.

## 8. Docs

- [x] 8.1 Design system, data source doc, AGENTS.md, READMEs, ROADMAP.md.

## 9. Validation

- [x] 9.1 Lint, build, unit tests, E2E, visual review in both themes and at phone width, reviewer audit.
