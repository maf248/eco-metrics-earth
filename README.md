# eco-metrics earth 🌍

An environmental metrics dashboard monorepo — tracking air quality, CO₂ emissions, global temperature, deforestation, wildfires, ocean health, endangered species, reforestation, glacier melting, plastic pollution, energy sources, waste recycling, and water footprint.

## Tech Stack

| Layer          | Technology                                                                                                                                                             | Version | Docs                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| **Monorepo**   | [NX](https://nx.dev)                                                                                                                                                   | 24.1.1  | [nx.dev/docs](https://nx.dev/getting-started/intro)                                          |
| **Runtime**    | [Node.js](https://nodejs.org) LTS                                                                                                                                      | 24.x    | [nodejs.org/docs](https://nodejs.org/docs/latest-v24.x/api/)                                 |
| **Frontend**   | [Next.js](https://nextjs.org) (App Router)                                                                                                                             | 16.5.3  | [nextjs.org/docs](https://nextjs.org/docs)                                                   |
| **UI**         | [React](https://react.dev)                                                                                                                                             | 19.3.1  | [react.dev](https://react.dev/reference/react)                                               |
| **Styling**    | [Tailwind CSS](https://tailwindcss.com)                                                                                                                                | 4.3.5   | [tailwindcss.com/docs](https://tailwindcss.com/docs)                                         |
| **Theming**    | React Context + localStorage                                                                                                                                           | —       | Light and dark mode support with persistent user preference via a theme toggle               |
| **Backend**    | [NestJS](https://nestjs.com)                                                                                                                                           | 12.7.4  | [docs.nestjs.com](https://docs.nestjs.com)                                                   |
| **Language**   | [TypeScript](https://www.typescriptlang.org)                                                                                                                           | 6.0.3   | [typescriptlang.org/docs](https://www.typescriptlang.org/docs/)                              |
| **Testing**    | [Jest](https://jestjs.io)                                                                                                                                              | 30.5.2  | [jestjs.io/docs](https://jestjs.io/docs/getting-started)                                     |
| **Testing**    | [Testing Library](https://testing-library.com)                                                                                                                         | 16.3.3  | [testing-library.com/docs](https://testing-library.com/docs/)                                |
| **E2E**        | [Playwright](https://playwright.dev)                                                                                                                                   | 1.66.1  | [playwright.dev/docs](https://playwright.dev/docs/intro)                                     |
| **A11y**       | [axe-core](https://github.com/dequelabs/axe-core-npm) (Playwright)                                                                                                     | 4.14.1  | [github.com/dequelabs/axe-core-npm](https://github.com/dequelabs/axe-core-npm)               |
| **Linting**    | [ESLint](https://eslint.org)                                                                                                                                           | 10.17.0 | [eslint.org/docs](https://eslint.org/docs/latest/)                                           |
| **Formatting** | [Prettier](https://prettier.io)                                                                                                                                        | 3.10.3  | [prettier.io/docs](https://prettier.io/docs/en/)                                             |
| **Config**     | [@nestjs/config](https://docs.nestjs.com/techniques/configuration)                                                                                                     | 12.1.1  | [docs.nestjs.com/techniques/configuration](https://docs.nestjs.com/techniques/configuration) |
| **API Docs**   | [@nestjs/swagger](https://docs.nestjs.com/openapi/introduction)                                                                                                        | 12.1.3  | [docs.nestjs.com/openapi/introduction](https://docs.nestjs.com/openapi/introduction)         |
| **Reactive**   | [RxJS](https://rxjs.dev)                                                                                                                                               | 7.8.2   | [rxjs.dev/guide](https://rxjs.dev/guide/overview)                                            |
| **Validation** | [class-validator](https://github.com/typestack/class-validator)                                                                                                        | 0.15.1  | [docs.nestjs.com/techniques/validation](https://docs.nestjs.com/techniques/validation)       |
| **Env schema** | [Joi](https://joi.dev)                                                                                                                                                 | 18.3.2  | [joi.dev/api](https://joi.dev/api/)                                                          |
| **Security**   | [Helmet](https://helmetjs.github.io)                                                                                                                                   | 9.0.0   | [helmetjs.github.io](https://helmetjs.github.io/)                                            |
| **Errors**     | [@sentry/nestjs](https://docs.sentry.io/platforms/javascript/guides/nestjs/) (API), [@sentry/nextjs](https://docs.sentry.io/platforms/javascript/guides/nextjs/) (web) | 11.16.0 | [docs.sentry.io](https://docs.sentry.io/platforms/javascript/)                               |
| **Rate limit** | [@nestjs/throttler](https://docs.nestjs.com/security/rate-limiting)                                                                                                    | 6.8.0   | [docs.nestjs.com/security/rate-limiting](https://docs.nestjs.com/security/rate-limiting)     |
| **Compiler**   | [SWC](https://swc.rs) (Jest transform)                                                                                                                                 | 1.16.32 | [swc.rs/docs](https://swc.rs/docs/getting-started)                                           |
| **Releases**   | [semantic-release](https://semantic-release.gitbook.io/semantic-release)                                                                                               | 25.0.9  | [semantic-release docs](https://semantic-release.gitbook.io/semantic-release)                |
| **Git hooks**  | [Husky](https://typicode.github.io/husky)                                                                                                                              | 9.1.7   | [typicode.github.io/husky](https://typicode.github.io/husky/)                                |
| **Git hooks**  | [lint-staged](https://github.com/lint-staged/lint-staged)                                                                                                              | 17.7.1  | [github.com/lint-staged/lint-staged](https://github.com/lint-staged/lint-staged)             |
| **Commits**    | [commitlint](https://commitlint.js.org)                                                                                                                                | 21.3.0  | [commitlint.js.org](https://commitlint.js.org/)                                              |

### Packages

| Package           | Name                  | Description                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared` | `@eco-metrics/shared` | Shared TypeScript types: `ApiResponse<T>`, `ApiResponseMeta`, `EcoCategory`, `ECO_CATEGORIES`, `MetricPoint`, `MetricSeries`, `DataSourceAttribution`, data sources catalog types, country codes and year-aligned series types, and the domain types of water footprint, CO₂ emissions, global temperature, energy sources and waste recycling |

### Deploy Targets

| App        | Platform                                         | Trigger                                                                                                                                               | Details                                                                                                                               |
| ---------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web` | [Vercel](https://vercel.com)                     | Auto-deploy from GitHub (`vercel.json`, `scripts/vercel-ignore.sh`); production waits for the CI check                                                | See [`docs/deploy/vercel.md`](./docs/deploy/vercel.md)                                                                                |
| `apps/api` | [Google Cloud Run](https://cloud.google.com/run) | `.github/workflows/deploy-api.yml`, called by `ci.yml` (API-related changes only): `main` → production after CI passes, `develop` → dev with the push | Services `eco-metrics-api` and `eco-metrics-api-dev` (Vercel previews) — see [`docs/deploy/cloud-run.md`](./docs/deploy/cloud-run.md) |

---

## Prerequisites

- **Node.js** v24 LTS — install via [nvm](https://github.com/nvm-sh/nvm): `nvm use`
- **npm** v11+ (bundled with Node 24)
- **Caddy** _(optional)_ — only needed for `npm run dev:local` (custom domain). See [`dev/README.md`](./dev/README.md)

---

## Getting Started

```bash
# Clone
git clone git@github.com:maf248/eco-metrics-earth.git
cd eco-metrics-earth

# Use correct Node version
nvm use

# Install dependencies
npm install

# Start both apps in parallel (web: 3000, api: 3001)
npm run dev

# Or start with custom local domain (requires Caddy — see dev/README.md)
npm run dev:local   # → https://eco-metrics.localhost
```

---

## Commands

```bash
# Development
npm run dev              # Start web (port 3000) + api (port 3001) in parallel
npm run dev:local        # Start apps + Caddy proxy → https://eco-metrics.localhost (requires Caddy)

# Build
npm run build            # Build all apps and packages

# Test
npm run test             # Run all unit tests across all projects
npm run e2e              # Run all E2E tests (full suite on chromium-desktop; @smoke, for browser or viewport sensitive checks, also on Firefox, WebKit and mobile)
npm run update-snapshots # Re-run unit tests updating Jest snapshots

# Lint
npm run lint             # Lint all projects with ESLint

# Format
npm run format           # Format all files with Prettier
npm run format:check     # Check formatting without writing

# Single project
npx nx dev web           # http://localhost:3000 (Next.js dev server)
npx nx serve api         # http://localhost:3001
npx nx test web
npx nx test api
npx nx test shared
npx nx e2e web           # Run only web E2E tests (starts web + api dev servers automatically)
npx nx build web
npx nx build api

# Type check
npm run typecheck

# Clean test reports and coverage
npm run clean:reports

# Reset workspace (removes node_modules, NX cache and build outputs, then reinstalls)
npm run reset

# Run only affected projects (useful after partial changes)
npx nx affected --target=test
npx nx affected --target=build

# Bundle analysis (webpack build only — opens HTML report in browser)
npm run analyze          # equivalent to: ANALYZE=true npx nx build web -- --webpack
```

---

## Project Structure

```
eco-metrics-earth/
├── apps/
│   ├── api/                     # NestJS BFF (deployed to Cloud Run)
│   │   └── src/
│   │       ├── app/             # AppModule, global pipeline helper
│   │       ├── health/          # Liveness (GET /api/v1/health) + dependencies check (GET /api/v1/health/dependencies, eight providers)
│   │       ├── modules/         # Per-category eco modules
│   │       │   ├── providers/owid/   # Cached OWID provider client (Grapher CSV + API v1 JSON)
│   │       │   ├── providers/copernicus-climate-pulse/ # Cached Copernicus Climate Pulse client (daily SST CSV) + its data-source status
│   │       │   ├── providers/noaa-lsa/ # Cached NOAA Laboratory for Satellite Altimetry client (sea level CSV) + its data-source status
│   │       │   ├── providers/gbif/   # Cached GBIF client (IUCN Red List checklist counts by category and group) + its data-source status
│   │       │   ├── providers/world-bank/ # Cached World Bank Open Data client (threatened species indicators) + its data-source status
│   │       │   ├── air-quality/      # Air quality module: two OWID-backed endpoints (PM2.5 and emissions, each with its own snapshot) and three bundled datasets (years of life lost from AQLI, population above PM2.5 thresholds from SatPM, sources of PM2.5 from McDuffie et al. 2021)
│   │       │   ├── co2-emissions/    # CO2 emissions module (OWID-backed, all countries in one payload)
│   │       │   ├── deforestation/    # Deforestation module: two endpoints, one per source (FAO forest area, Global Forest Watch tree cover loss by cause), both through OWID, each with its own snapshot
│   │       │   ├── wildfires/        # Wildfires module: four endpoints, one per section (burned area, year to date, land cover, CO2), all from GWIS through OWID, each with its own snapshot
│   │       │   ├── endangered-species/ # Endangered species module: three endpoints, one per provider (GBIF Red List counts, OWID Living Planet Index, World Bank threatened species by country), each with its own snapshot
│   │       │   ├── energy-sources/   # Energy sources module (OWID-backed electricity mix by source since 2000, all countries in one payload)
│   │       │   ├── global-temperature/ # Global temperature module (OWID-backed, anomaly vs 1991-2020, all countries in one payload)
│   │       │   ├── ocean-health/     # Ocean health module: five endpoints, one per section and provider (Copernicus, OWID, NOAA LSA)
│   │       │   ├── glacier-melting/    # Glacier melting module: four endpoints, two from the bundled GlaMBIE dataset and two from live providers (WGMS, NSIDC)
│   │       │   ├── plastic-pollution/  # Plastic pollution module: five endpoints, four from the bundled OECD dataset and one live (Cottom et al. through OWID)
│   │       │   ├── reforestation/      # Reforestation module: four endpoints, FAOSTAT planted vs natural forest and FAO FRA expansion through OWID (live), cited figures with the Potapov et al. dataset and Global Mangrove Watch mangroves (three bundled JSON files)
│   │       │   ├── waste-recycling/  # Module, controller, service + static World Bank dataset (data/)
│   │       │   ├── data-sources/     # Catalog of sources
│   │       │   └── water-footprint/  # Module, controller, service + static dataset (data/)
│   │       ├── common/          # Outbound HTTP client, provider errors (502), generic provider envelope (`envelope/`), last-good provider snapshots (`snapshots/`), year-aligned series builder (`series/`), global exception filter, catch-all 404 fallback
│   │       ├── config/          # AppConfigService (typed env vars)
│   │       └── main.ts          # Bootstrap — port 3001, prefix /api/v1
│   └── web/                     # Next.js App Router (deployed to Vercel)
│       ├── e2e/                 # Playwright E2E tests
│       └── src/
│           ├── app/             # Routes, layouts, pages
│           ├── components/      # Reusable UI components (charts/, air-quality/, co2-emissions/, global-temperature/, deforestation/, wildfires/, endangered-species/, energy-sources/, glacier-melting/, reforestation/, ocean-health/, waste-recycling/, country explorer, year and row data tables, data attribution)
│           └── lib/             # Utilities and helpers (BFF fetch, category page registry)
├── packages/
│   └── shared/                  # @eco-metrics/shared
│       └── src/lib/
│           ├── air-quality.ts              # Air quality wire types (PM2.5, emissions, years of life lost, exposure, sources) and the WHO guideline
│           ├── api-response.ts             # ApiResponse<T> union + ApiResponseMeta
│           ├── co2-emissions.ts            # CO2 emissions wire types
│           ├── country-codes.ts            # ISO alpha-3 -> alpha-2 crosswalk
│           ├── country-series.ts           # CountryEntity + DatasetIdentity shared by year-aligned payloads
│           ├── data-source-attribution.ts  # DataSourceAttribution (provider, license, source)
│           ├── data-sources.ts             # Data sources catalog types
│           ├── eco-category.ts             # EcoCategory type + ECO_CATEGORIES const
│           ├── deforestation.ts            # Deforestation wire types (forest area and share by country, tree cover loss by driver, driver ids)
│           ├── wildfires.ts                # Wildfires wire types (burned area and share by country, weekly curves of the latest year, burned land cover, CO2)
│           ├── endangered-species.ts       # Endangered species wire types (Red List counts by category and group, Living Planet Index, threatened species by country)
│           ├── energy-sources.ts           # Energy sources wire types (ENERGY_SOURCE_IDS, electricity generation by source)
│           ├── global-temperature.ts       # Global temperature wire types (anomaly, baseline, upstream origin)
│           ├── metric-series.ts            # MetricPoint + MetricSeries time-series shapes
│           ├── glacier-melting.ts          # Glacier melting wire types (GlaMBIE, reference glaciers, sea ice)
│           ├── plastic-pollution.ts        # Plastic pollution wire types (OECD use, waste, leakage, outlook; Cottom et al. countries)
│           ├── reforestation.ts            # Reforestation wire types (planted and natural forest, FRA expansion by period, mangroves, cited figures, Potapov dataset)
│           ├── ocean-health.ts             # Ocean health wire types (daily SST, annual anomaly, heat content, sea level, pH)
│           ├── waste-recycling.ts          # Waste & recycling wire types (generation, treatment, composition, world summary)
│           └── water-footprint.ts          # Water-footprint product, category and water-type types
├── dev/                         # Local development tooling (Caddy reverse proxy)
├── docs/                        # Architecture, data sources, deploy runbooks, design system, planning
├── openspec/                    # Spec-Driven Development artifacts
│   ├── specs/                   # Canonical specs per capability
│   └── changes/                 # Per-change: proposal, design, specs, tasks
│       └── archive/             # Completed changes moved here via /opsx:archive
├── postman/                     # Postman collections (collections/, environments/) for data provider APIs
├── scripts/                     # Helper scripts (Vercel ignore step, PWA icons, bundled dataset generators and source checks, among them `data:mangroves` and `data:reforestation`)
├── Dockerfile                   # Multi-stage image for apps/api (Cloud Run)
├── vercel.json                  # Vercel build config for apps/web
├── .nvmrc                       # Node.js v24
├── nx.json                      # NX workspace config (cache, targets)
├── tsconfig.base.json           # Root TS config + path aliases
└── package.json                 # Root workspace (npm workspaces)
```

---

## API Endpoints

| Method | Path                                               | Description                                                                                                                                                                                                                                                                                                                                                                                    |
| ------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/health`                                   | Health check — returns `{ status: 'ok' }`                                                                                                                                                                                                                                                                                                                                                      |
| `GET`  | `/api/v1/health/dependencies`                      | Provider reachability (Terminus) — `200` when up, `503` when a provider is down; not the `ApiResponse` envelope                                                                                                                                                                                                                                                                                |
| `GET`  | `/api/v1/air-quality/pm25`                         | Yearly population-weighted PM2.5 (µg/m³) of every place and the World since 1998, year-aligned; SatPM in `data.origin` (OWID)                                                                                                                                                                                                                                                                  |
| `GET`  | `/api/v1/air-quality/emissions`                    | Yearly emissions of SO₂, NOₓ, black carbon and NH₃ (thousand tonnes) of every place, the European Union and the World since 1950; CEDS in `data.origin` (OWID)                                                                                                                                                                                                                                 |
| `GET`  | `/api/v1/air-quality/life-expectancy`              | Years of life lost to human-made PM2.5 and population of 240 places and the World since 1998 (AQLI, bundled static dataset)                                                                                                                                                                                                                                                                    |
| `GET`  | `/api/v1/air-quality/exposure`                     | Share of the world population above 5 and 35 µg/m³ of PM2.5 since 1998 (SatPM, bundled static dataset)                                                                                                                                                                                                                                                                                         |
| `GET`  | `/api/v1/air-quality/sources`                      | Share of PM2.5 by ten groups of sources in 204 countries and the World, 2017 (McDuffie et al. 2021, bundled static dataset)                                                                                                                                                                                                                                                                    |
| `GET`  | `/api/v1/co2-emissions`                            | Annual CO2 emissions (total and per capita) for every country and World since 1950, year-aligned; `502` when the provider is unavailable and no stored snapshot exists (with one: `200` and `meta.stale: true`)                                                                                                                                                                                |
| `GET`  | `/api/v1/deforestation/forest-area`                | Forest area (hectares) and as a share of land area for every country and the World, 1990 to the latest FAO year, year-aligned; FAO Global Forest Resources Assessment 2025 in `data.origin` (OWID)                                                                                                                                                                                             |
| `GET`  | `/api/v1/deforestation/tree-cover-loss`            | Tree cover loss (hectares per year) by seven dominant causes for every country and the World since 2001, `null` = no value; WRI and Google DeepMind in `data.origin` (OWID, Global Forest Watch)                                                                                                                                                                                               |
| `GET`  | `/api/v1/wildfires/burned-area`                    | Hectares burned and share of land burned by country and the World, 2012 to the last complete year, year-aligned, `null` = no value; GWIS in `data.origin`, FAO land area in `data.landAreaOrigin` (GWIS through OWID, live)                                                                                                                                                                    |
| `GET`  | `/api/v1/wildfires/year-to-date`                   | Hectares burned since January 1 by week (52) for every country and the World: latest year, year before, and the lowest and highest of the earlier years; `lastWeek` is the last week with data (GWIS through OWID, live)                                                                                                                                                                       |
| `GET`  | `/api/v1/wildfires/land-cover`                     | Hectares burned in the World by type of land since 2002; a different satellite measurement from `burned-area` (GWIS through OWID, live)                                                                                                                                                                                                                                                        |
| `GET`  | `/api/v1/wildfires/emissions`                      | CO2 released by wildfires (tonnes per year) by country and the World since 2003 (GWIS through OWID, live)                                                                                                                                                                                                                                                                                      |
| `GET`  | `/api/v1/endangered-species/red-list`              | Species assessed by IUCN Red List category, overall and for eight taxonomic groups, with the dataset identity (GBIF; IUCN credit, DOI and license in `data.origin`)                                                                                                                                                                                                                            |
| `GET`  | `/api/v1/endangered-species/living-planet-index`   | Living Planet Index 1970-2022 (1970 = 1) for the World and five regions, with its confidence interval (OWID; WWF and ZSL)                                                                                                                                                                                                                                                                      |
| `GET`  | `/api/v1/endangered-species/threatened-by-country` | Threatened mammals, birds, fish and plants per country for 2022, `null` = not reported (World Bank; IUCN, UNEP-WCMC and FishBase)                                                                                                                                                                                                                                                              |
| `GET`  | `/api/v1/energy-sources`                           | Electricity generation (TWh) by source for every country and World since 2000, year-aligned (electricity only; `null` = no reported value) with the Ember origin; `502` when the provider is unavailable and no stored snapshot exists (with one: `200` and `meta.stale: true`)                                                                                                                |
| `GET`  | `/api/v1/global-temperature`                       | Annual temperature anomaly (°C vs the 1991-2020 average) for every country and World since 1940, year-aligned, plus the World series since 1850 against the pre-industrial 1861-1890 baseline (with 95% bounds) and the upstream origins (Copernicus ERA5, Met Office HadCRUT5); `502` when the provider is unavailable and no stored snapshot exists (with one: `200` and `meta.stale: true`) |
| `GET`  | `/api/v1/ocean-health/sea-surface-temperature`     | Daily sea surface temperature (°C, ocean 60°S-60°N) since 1979 aligned by calendar day, with the 1991-2020 climatology, the latest and record days and the last 90 days (Copernicus Climate Pulse); `502` without data                                                                                                                                                                         |
| `GET`  | `/api/v1/ocean-health/sea-surface-anomaly`         | Annual sea surface temperature anomaly (°C vs 1861-1890) for World and both hemispheres with 95% bounds (OWID, HadSST)                                                                                                                                                                                                                                                                         |
| `GET`  | `/api/v1/ocean-health/ocean-heat-content`          | Ocean heat content of the World (10²² J) down to 700 m and 2000 m, one series per source (OWID; NOAA NCEI, US EPA)                                                                                                                                                                                                                                                                             |
| `GET`  | `/api/v1/ocean-health/sea-level`                   | Global mean sea level anomaly (mm) per satellite mission, with the trend and the data end date (NOAA Laboratory for Satellite Altimetry)                                                                                                                                                                                                                                                       |
| `GET`  | `/api/v1/ocean-health/ocean-ph`                    | Ocean pH at Hawaii: monthly and rolling yearly average (OWID; Hawaii Ocean Time-series)                                                                                                                                                                                                                                                                                                        |
| `GET`  | `/api/v1/glacier-melting/global-mass-change`       | Global glacier mass change per year, 2000-2023 (Gt, uncertainty as a 95% confidence interval, m w.e.), from the bundled GlaMBIE dataset (WGMS and ESA)                                                                                                                                                                                                                                         |
| `GET`  | `/api/v1/glacier-melting/regions`                  | Glacier mass change per year of the 19 glacier regions, 2000-2023 (Gt and m w.e.), from the bundled GlaMBIE dataset                                                                                                                                                                                                                                                                            |
| `GET`  | `/api/v1/glacier-melting/reference-glaciers`       | Annual and cumulative mass balance of the WGMS reference glaciers since 1970 (mm w.e.), with the number of glaciers per year (WGMS)                                                                                                                                                                                                                                                            |
| `GET`  | `/api/v1/glacier-melting/sea-ice`                  | Daily Arctic and Antarctic sea ice extent since 1978 (million km²), calendar-day aligned, with the 1981-2010 average, the record low, the last 90 days, yearly minimum and maximum and September means (NSIDC Sea Ice Index)                                                                                                                                                                   |
| `GET`  | `/api/v1/plastic-pollution/plastics-use`           | Plastics use per year, 1990-2019 (Mt), world, with the 13 applications of the last year (OECD)                                                                                                                                                                                                                                                                                                 |
| `GET`  | `/api/v1/plastic-pollution/waste`                  | Plastic waste by end-of-life fate (recycled, incinerated, landfilled, mismanaged or littered), 2000-2019 (Mt), 16 regions (OECD)                                                                                                                                                                                                                                                               |
| `GET`  | `/api/v1/plastic-pollution/leakage`                | Plastic leaked to rivers, lakes and the ocean and their accumulated stock, 2000-2019, the 2019 leakage to the environment and the cited garbage patch and floating plastic figures (OECD, Lebreton et al., Kaandorp et al.)                                                                                                                                                                    |
| `GET`  | `/api/v1/plastic-pollution/countries`              | Plastic pollution in 2020 by country: total, per person and plastic waste per person (Cottom et al. through OWID)                                                                                                                                                                                                                                                                              |
| `GET`  | `/api/v1/plastic-pollution/outlook`                | Three scenarios to 2060 for plastics use, waste, leakage and stock, world (OECD)                                                                                                                                                                                                                                                                                                               |
| `GET`  | `/api/v1/reforestation/forest-composition`         | Planted and naturally regenerating forest area per year, 1990-2025 (hectares), World and about 180 countries (FAOSTAT, live)                                                                                                                                                                                                                                                                   |
| `GET`  | `/api/v1/reforestation/forest-expansion`           | Forest expansion, afforestation and deforestation by country in the five FAO FRA 2025 reporting periods (hectares per year; no World row) (FAO through OWID, live)                                                                                                                                                                                                                             |
| `GET`  | `/api/v1/reforestation/restoration`                | Restoration pledges and potential, forest carbon sink, recovery and tree count (cited figures) and the Potapov et al. net tree cover change 2000-2020 by country (bundled)                                                                                                                                                                                                                     |
| `GET`  | `/api/v1/reforestation/mangroves`                  | Mangrove extent, gain and loss per year, 1985-2025 (km²), World and every country with data (Global Mangrove Watch v4.1.12, bundled)                                                                                                                                                                                                                                                           |
| `GET`  | `/api/v1/waste-recycling`                          | Municipal waste of every country and the world (World Bank What a Waste 3.0, bundled static dataset): generation in 2022 and projected to 2050, treatment and composition shares, with the World Bank attribution                                                                                                                                                                              |
| `GET`  | `/api/v1/water-footprint/products`                 | Static product water-footprint dataset (60 products, with citations), with attribution in `meta` — optional `category` filter (`food-beverages`, `textiles`, `technology`, `manufactured`, `digital-computing`, `vehicles`, `energy-extractives`)                                                                                                                                              |
| `GET`  | `/api/v1/data-sources`                             | Catalog of the data sources in use (live providers with the upstream origins of their data, and static datasets with their publications)                                                                                                                                                                                                                                                       |

Base URL (development): `http://localhost:3001`

The deployed API is private: every request except `GET /api/v1/health` needs a valid `X-Internal-Api-Key` (`401` otherwise). Its URL lives only in the Vercel `API_BASE_URL` variable.

Swagger UI (when `SWAGGER_ENABLED=true`, disabled in production): `http://localhost:3001/api/docs`

See [`apps/api/README.md`](./apps/api/README.md) for the BFF architecture, cross-cutting concerns and deploy details.

---

## Versioning & Releases

This monorepo uses **independent versioning** via [semantic-release](https://semantic-release.gitbook.io/semantic-release) with [Conventional Commits](https://www.conventionalcommits.org/).

### Strategy

Each package/app has its own version number and Git tag:

| Package                            | Tag format   | Config                    | Scope filter (commit-analyzer)                         | Scope filter (changelog)  |
| ---------------------------------- | ------------ | ------------------------- | ------------------------------------------------------ | ------------------------- |
| **Root** (`package.json`)          | `v2.5.0`     | `.releaserc.mjs`          | All commits bump version                               | All commits appear        |
| **Web** (`apps/web`)               | `web-v2.5.0` | `apps/web/.releaserc.mjs` | Ignores `api`, `tooling`, `docs`, `postman`, `release` | `web`, `shared`, unscoped |
| **API** (`apps/api`)               | `api-v2.5.0` | `apps/api/.releaserc.mjs` | Ignores `web`, `tooling`, `docs`, `postman`, `release` | `api`, `shared`, unscoped |
| **Shared** (`@eco-metrics/shared`) | `v1.2.0`     | Manual                    | Not independently released                             | —                         |

### How it works

- **Commit-analyzer** decides which packages get a version bump based on commit scope (`feat(api): ...` bumps API, `feat(web): ...` bumps web, `feat(shared): ...` bumps both apps since they depend on it).
- **Release-notes-generator** filters commits by scope so each `CHANGELOG.md` only shows changes relevant to that package:
  - Root `CHANGELOG.md` → complete monorepo history
  - Web `CHANGELOG.md` → only `web` and `shared` changes
  - API `CHANGELOG.md` → only `api` and `shared` changes
- **Unscoped commits** (e.g., `feat: add global config`) affect all packages.

### Release workflow

Releases are automated via `.github/workflows/release.yml` on every push to `main`. The workflow runs semantic-release sequentially (root → web → api), then syncs the workspace `version` fields in `package-lock.json` with the bumped `package.json` versions via `scripts/sync-lockfile-versions.mjs` (a deterministic patch — no dependency resolution, no transitive changes), and finally auto-back-merges `main` into `develop` to keep both branches synchronized with the same versions and changelogs.

### CI

`.github/workflows/ci.yml` runs once per push, on every branch. Two kinds of job start in parallel: `checks` (format check → lint → typecheck → build → unit tests) and four E2E shards (Playwright, `--shard=<n>/4`); the gate job `Format, Lint, Typecheck, Build & Test` passes only when all of them pass, and it is the check that Vercel and the production API deploy wait for. A `develop` → `main` pull request shows the checks of the push run on its head commit, and the merge's push to `main` runs CI again before production. The verification jobs run inside the official Playwright container (`mcr.microsoft.com/playwright:v<version>-noble`), so CI never installs browsers or OS packages; `scripts/check-playwright-image.mjs` fails the run early if the image tag differs from the installed `@playwright/test` version. A separate job, `Build API image (no push)`, builds the API `Dockerfile` without publishing it, only when an image input changes (`scripts/api-image-inputs.pattern`), with the GitHub Actions layer cache; the production API deploy waits for it.

---

## Environment Variables

Copy the example files before running locally:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### `apps/api/.env.example`

| Variable                                     | Default                                                      | Description                                                                                                                                                                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                       | `3001`                                                       | Port the API listens on (injected by Cloud Run in production — never set it manually there)                                                                                                                                                                 |
| `NODE_ENV`                                   | `development`                                                | Node environment                                                                                                                                                                                                                                            |
| `CORS_ORIGIN`                                | `http://localhost:3000`                                      | Comma-separated list of exact allowed CORS origins (single origin is valid; no wildcards)                                                                                                                                                                   |
| `CORS_ORIGIN_PATTERN`                        | —                                                            | Optional anchored regex (`^...$`) for pattern-based origins such as Vercel preview URLs (empty/unset = no pattern)                                                                                                                                          |
| `SWAGGER_ENABLED`                            | `false`                                                      | Enable OpenAPI/Swagger UI. Set to `true` for local development, `false` in production.                                                                                                                                                                      |
| `OWID_GRAPHER_BASE_URL`                      | `https://ourworldindata.org/grapher`                         | OWID Grapher base URL; must not end with a trailing slash                                                                                                                                                                                                   |
| `OWID_API_BASE_URL`                          | `https://api.ourworldindata.org/v1`                          | OWID API v1 base URL; must not end with a trailing slash                                                                                                                                                                                                    |
| `OWID_HTTP_TIMEOUT_MS`                       | `10000`                                                      | Per-attempt HTTP timeout for OWID requests, in milliseconds (1 000–60 000)                                                                                                                                                                                  |
| `OWID_CACHE_TTL_SECONDS`                     | `86400`                                                      | In-memory cache TTL for parsed OWID responses, in seconds (60–604 800 = 7 days)                                                                                                                                                                             |
| `COPERNICUS_CLIMATE_PULSE_BASE_URL`          | `https://sites.ecmwf.int/data/climatepulse/data/series`      | Copernicus Climate Pulse base URL (daily sea surface temperature CSV); must not end with a trailing slash                                                                                                                                                   |
| `COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS` | `21600`                                                      | In-memory cache TTL for the parsed Climate Pulse file, in seconds (60–86 400 = 1 day)                                                                                                                                                                       |
| `NOAA_LSA_BASE_URL`                          | `https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/slr` | NOAA Laboratory for Satellite Altimetry base URL (sea level CSV); must not end with a trailing slash                                                                                                                                                        |
| `NOAA_LSA_CACHE_TTL_SECONDS`                 | `604800`                                                     | In-memory cache TTL for the parsed NOAA LSA file, in seconds (3 600–2 592 000 = 30 days)                                                                                                                                                                    |
| `GBIF_BASE_URL`                              | `https://api.gbif.org/v1`                                    | GBIF API base URL (IUCN Red List checklist species counts); must not end with a trailing slash                                                                                                                                                              |
| `GBIF_CACHE_TTL_SECONDS`                     | `86400`                                                      | In-memory cache TTL for the parsed GBIF counts, in seconds (3 600–604 800 = 7 days)                                                                                                                                                                         |
| `WORLD_BANK_BASE_URL`                        | `https://api.worldbank.org/v2`                               | World Bank Open Data API base URL (threatened species by country); must not end with a trailing slash                                                                                                                                                       |
| `WORLD_BANK_CACHE_TTL_SECONDS`               | `604800`                                                     | In-memory cache TTL for the parsed World Bank indicators, in seconds (3 600–2 592 000 = 30 days)                                                                                                                                                            |
| `WGMS_BASE_URL`                              | `https://wgms.ch/data/faq`                                   | World Glacier Monitoring Service base URL (reference glacier mass balance CSV); must not end with a trailing slash                                                                                                                                          |
| `WGMS_CACHE_TTL_SECONDS`                     | `604800`                                                     | In-memory cache TTL for the parsed WGMS file, in seconds (3 600–2 592 000 = 30 days)                                                                                                                                                                        |
| `NSIDC_BASE_URL`                             | `https://noaadata.apps.nsidc.org/NOAA/G02135`                | NSIDC Sea Ice Index base URL (daily extent and climatology CSVs); must not end with a trailing slash                                                                                                                                                        |
| `NSIDC_CACHE_TTL_SECONDS`                    | `21600`                                                      | In-memory cache TTL for the parsed NSIDC files, in seconds (3 600–604 800 = 7 days)                                                                                                                                                                         |
| `FAOSTAT_BULK_BASE_URL`                      | `https://bulks-faostat.fao.org/production`                   | FAOSTAT bulk download base URL (Land Use zip with planted and naturally regenerating forest); must not end with a trailing slash                                                                                                                            |
| `FAOSTAT_CACHE_TTL_SECONDS`                  | `604800`                                                     | In-memory cache TTL for the parsed FAOSTAT file, in seconds (3 600–2 592 000 = 30 days)                                                                                                                                                                     |
| `TRUST_PROXY_HOPS`                           | `0`                                                          | Trusted reverse-proxy hops in front of the API (Express `trust proxy`). Cloud Run uses `1` (set by the deploy workflow)                                                                                                                                     |
| `SNAPSHOT_BUCKET`                            | —                                                            | Optional GCS bucket for provider snapshots (empty/unset disables persistence). When OWID is down the API serves the last stored payload with `meta.stale: true` instead of a 502. Set by the deploy workflow from the `SNAPSHOT_BUCKET` repository variable |
| `SNAPSHOT_PREFIX`                            | —                                                            | Object prefix of the environment inside the bucket (kebab-case, `production` or `development`); required when `SNAPSHOT_BUCKET` is set, set by the deploy workflow                                                                                          |
| `LOG_LEVEL`                                  | —                                                            | Optional log verbosity: fatal, error, warn, info, debug, trace or silent. Defaults to info in production, debug in development and silent in test.                                                                                                          |
| `GCP_PROJECT_ID`                             | —                                                            | Optional GCP project id; enables Cloud Logging trace correlation. Set by the deploy workflow.                                                                                                                                                               |
| `SENTRY_DSN`                                 | —                                                            | Optional Sentry DSN (https URI) of the API project; empty/unset disables Sentry. Set by the deploy workflow from the `SENTRY_DSN_API` repository variable                                                                                                   |
| `SENTRY_ENVIRONMENT`                         | —                                                            | Optional Sentry environment (kebab-case); the deploy workflow sets the deploy target (`production` or `development`)                                                                                                                                        |
| `SENTRY_RELEASE`                             | —                                                            | Optional Sentry release (1 to 200 characters, no whitespace); the deploy workflow sets the commit SHA                                                                                                                                                       |
| `INTERNAL_API_KEY`                           | —                                                            | Shared secret (min 32 chars), **required when `NODE_ENV=production`**; every request except `GET /api/v1/health` needs a matching `X-Internal-Api-Key` header (`401` otherwise). Mounted from Secret Manager in production                                  |

### `apps/web/.env.example`

| Variable                 | Default                        | Description                                                                                                               |
| ------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`   | `http://localhost:3000`        | Canonical base URL for SEO metadata (Open Graph, canonical links)                                                         |
| `API_BASE_URL`           | `http://localhost:3001/api/v1` | Base URL of the NestJS BFF (server-side only). On Vercel: Production → `eco-metrics-api`, Preview → `eco-metrics-api-dev` |
| `INTERNAL_API_KEY`       | —                              | Server-only secret sent as `X-Internal-Api-Key`; the API answers `401` without it. Never `NEXT_PUBLIC_`                   |
| `NEXT_PUBLIC_SENTRY_DSN` | —                              | Optional Sentry DSN of the web project (public, inlined at build); empty/unset disables Sentry                            |
| `SENTRY_AUTH_TOKEN`      | —                              | Secret, a Vercel build-time variable only (source map upload). Never committed; local builds run without it               |
| `ANALYZE`                | `false`                        | Set to `true` to generate bundle analysis report on build (webpack only)                                                  |

---

## Shared Types (`@eco-metrics/shared`)

```typescript
// API response wrapper (discriminated union)
type ApiResponse<T> =
  | { success: true; data: T; status: number; meta?: ApiResponseMeta }
  | { success: false; error: string; status: number; meta?: ApiResponseMeta };

interface ApiResponseMeta {
  source: DataSourceAttribution;
  fetchedAt: string;
}

interface DataSourceAttribution {
  provider: string;
  license: string;
  sourceUrl: string;
  lastUpdated: string;
}

// Eco categories
const ECO_CATEGORIES = {
  WASTE_RECYCLING: 'waste-recycling',
  AIR_QUALITY: 'air-quality',
  ENDANGERED_SPECIES: 'endangered-species',
  GLOBAL_TEMPERATURE: 'global-temperature',
  DEFORESTATION: 'deforestation',
  WILDFIRES: 'wildfires',
  OCEAN_HEALTH: 'ocean-health',
  CO2_EMISSIONS: 'co2-emissions',
  REFORESTATION: 'reforestation',
  GLACIER_MELTING: 'glacier-melting',
  PLASTIC_POLLUTION: 'plastic-pollution',
  ENERGY_SOURCES: 'energy-sources',
  WATER_FOOTPRINT: 'water-footprint',
} as const;

type EcoCategory = (typeof ECO_CATEGORIES)[keyof typeof ECO_CATEGORIES];

// Time-series shape used by provider clients and BFF endpoints
interface MetricPoint {
  year: number;
  value: number | null;
}

interface MetricSeries {
  entityName: string;
  entityCode: string;
  points: MetricPoint[];
}

// Water footprint (see packages/shared/src/lib/water-footprint.ts)
type WaterFootprintWaterType =
  'blue' | 'green-blue' | 'green-blue-grey' | 'lifecycle-onsite' | 'lifecycle-total';

interface WaterFootprintProduct {
  product: string;
  category: WaterFootprintCategory;
  waterFootprintLiters: number | null;
  unit: string;
  waterType: WaterFootprintWaterType;
  source: string;
  sourceUrl: string;
  methodology?: string;
}
```

---

## Development Conventions

- **Language:** all code, comments, and commit messages in English.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) — `type(scope): description`
- **Branches:** `develop` is the integration branch; work lands there or in short-lived `feature/*` branches off it. `main` and `develop` are protected against deletion and force pushes; changes reach `main` through Pull Requests by convention, enforced locally by the husky `pre-push` hook.
- **Specs:** non-trivial changes follow the Spec-Driven Development workflow with [OpenSpec](./openspec/) (proposal → approval → implementation → archive).
- **Tests:** always use `it('...')`, group with `describe('...')`; Playwright E2E tests use `test('...')`.
- **TypeScript:** strict mode enabled across all projects

See [`AGENTS.md`](./AGENTS.md) for the full development guide.

---

## Documentation

| Path                                                           | Content                                                         |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| [`docs/architecture.md`](./docs/architecture.md)               | Architecture diagram: categories, providers and bundled data    |
| [`docs/data-sources/`](./docs/data-sources/)                   | Research on data providers and licensing per eco category       |
| [`docs/deploy/cloud-run.md`](./docs/deploy/cloud-run.md)       | GCP / gcloud / GitHub / Vercel runbook for deploying `apps/api` |
| [`docs/deploy/vercel.md`](./docs/deploy/vercel.md)             | Vercel Deployment Checks runbook: gate web production on CI     |
| [`docs/design-system.md`](./docs/design-system.md)             | Presentation source of truth: theming, palettes, a11y           |
| [`docs/technical/libraries.md`](./docs/technical/libraries.md) | Library candidates catalogue (research, not decisions)          |
| [`docs/planning/`](./docs/planning/)                           | Feature planning notes                                          |

---

## Roadmap

See [`ROADMAP.md`](./ROADMAP.md) for planned improvements and features.
