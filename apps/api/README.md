# api — NestJS BFF

Backend For Frontend for eco-metrics earth. Exposes a REST API under `/api/v1` consumed by the Next.js frontend.

- **Framework:** NestJS 12
- **Port:** 3001 (development)
- **Global prefix:** `/api/v1`
- **Deploy target:** Cloud Run

---

## Architecture

### Bootstrap (`src/main.ts`)

1. Creates the NestJS application via `NestFactory.create<NestExpressApplication>(AppModule)`
2. Registers a global `ValidationPipe` (`class-validator` + `class-transformer`) — validates, strips unknown fields, and auto-transforms types
3. Applies `helmet` (security HTTP headers)
4. Sets global route prefix `api/v1`
5. Enables CORS restricted to the configured origins (`AppConfigService.corsOrigins`) — exact origins from `CORS_ORIGIN` plus the optional anchored regex in `CORS_ORIGIN_PATTERN`
6. Sets Express `trust proxy` to `TRUST_PROXY_HOPS` (exact hop count, never `true`) so `req.ip` is the real client address
7. Enables shutdown hooks (`app.enableShutdownHooks()`) so `SIGTERM`/`SIGINT` drain in-flight requests and terminate (Nest re-raises the signal after closing, so the process ends by `SIGTERM`, status 143)
8. Listens on the configured port

### Module structure

```
src/
├── app/
│   ├── app.module.ts       # Root module — wires all imports and global providers
│   └── global-pipeline.ts  # applyGlobalPipeline — global ValidationPipe + exception filter (shared by main.ts and tests)
├── health/
│   ├── health.module.ts
│   ├── health.controller.ts               # GET /api/v1/health (liveness only)
│   ├── dependencies-health.controller.ts  # GET /api/v1/health/dependencies (Terminus)
│   ├── owid.health-indicator.ts           # One indicator per provider
│   ├── copernicus-climate-pulse.health-indicator.ts  # HEAD probe of the Climate Pulse file
│   ├── noaa-lsa.health-indicator.ts       # HEAD probe of the NOAA LSA file
│   ├── gbif.health-indicator.ts           # HEAD probe of the IUCN Red List dataset record on GBIF
│   ├── world-bank.health-indicator.ts     # HEAD probe of the World Bank country endpoint
│   └── faostat.health-indicator.ts        # HEAD probe of the FAOSTAT Land Use zip (eight providers in total)
├── config/
│   ├── app-config.module.ts  # @Global module that provides and exports AppConfigService
│   └── app-config.service.ts # Typed wrapper over @nestjs/config
├── modules/
│   ├── air-quality/          # AirQualityModule — two OWID-backed endpoints (PM2.5 and emissions, each with its own snapshot) and three bundled datasets (years of life lost from AQLI, population above PM2.5 thresholds from SatPM, sources of PM2.5 from McDuffie et al. 2021)
│   ├── co2-emissions/        # Co2EmissionsModule — OWID-backed endpoint (service, controller, constants)
│   ├── deforestation/        # DeforestationModule — two endpoints, one per source (forest area from FAO FRA 2025, tree cover loss by cause from Global Forest Watch), both through OWID, each with its own snapshot and origin credit
│   ├── wildfires/            # WildfiresModule — four endpoints, one per section (burned area, year to date, land cover, CO2), all from GWIS through OWID, each with its own snapshot; indicator ids resolved from the chart, complete years only outside year-to-date
│   ├── endangered-species/   # EndangeredSpeciesModule — three endpoints, one per provider (Red List counts from GBIF, Living Planet Index from OWID, threatened species by country from the World Bank), each with its own snapshot and origin credit
│   ├── energy-sources/       # EnergySourcesModule — OWID-backed endpoint (service, controller, constants, Ember origin, 2000+ licensing note)
│   ├── global-temperature/   # GlobalTemperatureModule — OWID-backed endpoint (service, controller, constants, baseline guard)
│   ├── ocean-health/         # OceanHealthModule — five endpoints, one per section and provider (daily SST, annual anomaly, heat content, sea level, pH), each with its own snapshot
│   ├── glacier-melting/    # Glacier melting module: four endpoints, two from the bundled GlaMBIE dataset and two from live providers (WGMS, NSIDC)
│   ├── plastic-pollution/  # Plastic pollution module: five endpoints, four from the bundled OECD dataset and one live (Cottom et al. through OWID)
│   ├── reforestation/      # ReforestationModule — four endpoints: forest-composition (FAOSTAT) and forest-expansion (FAO FRA 2025 through OWID) live with their own snapshots, restoration and mangroves from three bundled JSON files (cited figures, Potapov et al., Global Mangrove Watch), always fresh
│   │   └── data/           # reforestation-cited-figures.json (hand-maintained), reforestation-potapov.json and reforestation-mangroves.json (generated)
│   ├── waste-recycling/      # WasteRecyclingModule — static World Bank dataset (module, controller, service with shape validation, attribution)
│   │   └── data/
│   │       └── waste-recycling.json  # Generated: 217 countries, treatment, composition, projections to 2050
│   ├── data-sources/         # DataSourcesModule — aggregates @DataSourceContributor() providers into the catalog
│   ├── providers/
│   │   ├── owid/             # OwidModule — cached OWID provider client (Grapher CSV + API v1 JSON) + OwidProviderStatus (the single OWID data-source declaration)
│   │   ├── copernicus-climate-pulse/ # Cached Climate Pulse client (daily SST CSV), pure parser, status (data-source declaration)
│   │   ├── noaa-lsa/         # Cached NOAA Laboratory for Satellite Altimetry client (sea level CSV), pure parser, status
│   │   ├── gbif/             # Cached GBIF client (ten requests per assembly, bounded concurrency), pure parser with sanity guards, license guard, status
│   │   ├── world-bank/       # Cached World Bank Open Data client (four indicators), pure parser (countries only), status
│   │   └── faostat/          # Cached FAOSTAT client (bulk zip read by a streaming reader, `fflate`), pure parser with the area-code table, status
│   └── water-footprint/      # WaterFootprintModule — module, controller, service, attribution
│       └── data/
│           └── water-footprint.json  # Static product dataset (60 products, with citations)
├── common/
│   ├── origins/              # `FAO_FRA_ORIGIN`, shared by the deforestation and reforestation modules
│   ├── envelope/             # `buildProviderEnvelope`: the `ApiResponse` of any provider-backed endpoint (`buildOwidEnvelope` delegates to it)
│   ├── errors/               # `ProviderError` / `ProviderDataError` — mapped to 502 by the global filter
│   ├── snapshots/            # `ProviderSnapshotService.resolve`: last good provider payload in GCS (`SNAPSHOT_BUCKET`), disabled when unset
│   ├── series/               # `buildYearAlignedEntities`: generic year-aligned country-entity builder shared by the OWID-backed categories
│   ├── fallback/             # Catch-all JSON 404 fallback for unknown routes
│   ├── filters/              # Global exception filter (`AllExceptionsFilter`)
│   ├── publishers/           # `resolvePublisher`: licensor that republishes a source URL
│   └── http/                 # Outbound HTTP client + errors + injectable OUTBOUND_FETCH token
└── main.ts
```

### Cross-cutting concerns (AppModule)

| Concern            | Solution                                                          | Configuration                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Env validation     | `@nestjs/config` + Joi                                            | Validates `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `CORS_ORIGIN_PATTERN`, `SWAGGER_ENABLED`, `TRUST_PROXY_HOPS`, `INTERNAL_API_KEY`, `SNAPSHOT_BUCKET`, `SNAPSHOT_PREFIX`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE`, and `OWID_*` vars on startup; `abortEarly: true`                                                                                                                   |
| Rate limiting      | `@nestjs/throttler` + global `ThrottlerGuard`                     | Two tiers per real client IP (`req.ip` with `trust proxy` = `TRUST_PROXY_HOPS`), **per instance, in-memory**: 300 req / 60 s with a valid `X-Internal-Api-Key`, 30 req / 60 s without. `GET /health` is exempt                                                                                                                                                                                |
| Security headers   | `helmet` (Express middleware)                                     | Applied at bootstrap, before NestJS routing                                                                                                                                                                                                                                                                                                                                                   |
| CORS               | NestJS built-in `enableCors`                                      | Restricted to `CORS_ORIGIN` (exact list) plus optional `CORS_ORIGIN_PATTERN` regex                                                                                                                                                                                                                                                                                                            |
| Request validation | `class-validator` + `class-transformer` + global `ValidationPipe` | `whitelist`, `forbidNonWhitelisted`, `transform`                                                                                                                                                                                                                                                                                                                                              |
| Outbound HTTP      | `OutboundHttpClient` (`common/http/`)                             | Node 24 native `fetch` with per-attempt timeout, bounded retry, and identifiable `User-Agent`; stubbed via `OUTBOUND_FETCH` in tests                                                                                                                                                                                                                                                          |
| Provider caching   | `@nestjs/cache-manager` + in-memory store                         | Module-scoped inside each provider module (`OwidModule`, `CopernicusClimatePulseModule`, `NoaaLsaModule`, `GbifModule`, `WorldBankModule`); TTL from `OWID_CACHE_TTL_SECONDS`, `COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS`, `NOAA_LSA_CACHE_TTL_SECONDS`, `GBIF_CACHE_TTL_SECONDS` and `WORLD_BANK_CACHE_TTL_SECONDS`; parsed payloads only; callers always receive copies, never cache refs |

### AppConfigService

Typed accessor for environment variables. Required variables (`PORT`, `NODE_ENV`, `CORS_ORIGIN`) are read with `ConfigService.getOrThrow()` — if missing they throw at startup instead of failing silently at runtime. Optional variables (`CORS_ORIGIN_PATTERN`, `SWAGGER_ENABLED`) are read with `get()` and fall back to no-pattern / `false` when unset.

```typescript
appConfig.port; // PORT
appConfig.nodeEnv; // NODE_ENV
appConfig.corsOrigins; // CORS_ORIGIN (+ optional CORS_ORIGIN_PATTERN as a RegExp)
appConfig.owidGrapherBaseUrl; // OWID_GRAPHER_BASE_URL
appConfig.owidApiBaseUrl; // OWID_API_BASE_URL
appConfig.owidHttpTimeoutMs; // OWID_HTTP_TIMEOUT_MS
appConfig.owidCacheTtlSeconds; // OWID_CACHE_TTL_SECONDS
appConfig.copernicusClimatePulseBaseUrl; // COPERNICUS_CLIMATE_PULSE_BASE_URL
appConfig.copernicusClimatePulseCacheTtlSeconds; // COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS
appConfig.noaaLsaBaseUrl; // NOAA_LSA_BASE_URL
appConfig.noaaLsaCacheTtlSeconds; // NOAA_LSA_CACHE_TTL_SECONDS
appConfig.gbifBaseUrl; // GBIF_BASE_URL
appConfig.gbifCacheTtlSeconds; // GBIF_CACHE_TTL_SECONDS
appConfig.worldBankBaseUrl; // WORLD_BANK_BASE_URL
appConfig.worldBankCacheTtlSeconds; // WORLD_BANK_CACHE_TTL_SECONDS
appConfig.wgmsBaseUrl; // WGMS_BASE_URL
appConfig.wgmsCacheTtlSeconds; // WGMS_CACHE_TTL_SECONDS
appConfig.nsidcBaseUrl; // NSIDC_BASE_URL
appConfig.nsidcCacheTtlSeconds; // NSIDC_CACHE_TTL_SECONDS
appConfig.faostatBulkBaseUrl; // FAOSTAT_BULK_BASE_URL
appConfig.faostatCacheTtlSeconds; // FAOSTAT_CACHE_TTL_SECONDS
appConfig.trustProxyHops; // TRUST_PROXY_HOPS (default 0)
appConfig.internalApiKey; // INTERNAL_API_KEY (undefined when unset or empty)
```

---

## Endpoints

| Method | Path                                               | Description                                                                                                                                                                                                                                                                                                                                      | Response                                            |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `GET`  | `/api/v1/health`                                   | Liveness check                                                                                                                                                                                                                                                                                                                                   | `{ status: 'ok' }`                                  |
| `GET`  | `/api/v1/health/dependencies`                      | Provider reachability check (Terminus). Not the `ApiResponse` envelope; `GET /health` stays liveness-only                                                                                                                                                                                                                                        | `{ status, info, error, details }` — `200` or `503` |
| `GET`  | `/api/v1/air-quality/pm25`                         | Yearly population-weighted PM2.5 (µg/m³) of every place and the World since 1998, year-aligned; SatPM in `data.origin` (OWID)                                                                                                                                                                                                                    | `ApiResponse<Pm25Data>`                             |
| `GET`  | `/api/v1/air-quality/emissions`                    | Yearly emissions of SO₂, NOₓ, black carbon and NH₃ (thousand tonnes) of every place, the European Union and the World since 1950; CEDS in `data.origin` (OWID)                                                                                                                                                                                   | `ApiResponse<AirEmissionsData>`                     |
| `GET`  | `/api/v1/air-quality/life-expectancy`              | Years of life lost to human-made PM2.5 and population of 240 places and the World since 1998 (AQLI, bundled static dataset)                                                                                                                                                                                                                      | `ApiResponse<LifeExpectancyData>`                   |
| `GET`  | `/api/v1/air-quality/exposure`                     | Share of the world population above 5 and 35 µg/m³ of PM2.5 since 1998 (SatPM, bundled static dataset)                                                                                                                                                                                                                                           | `ApiResponse<Pm25ExposureData>`                     |
| `GET`  | `/api/v1/air-quality/sources`                      | Share of PM2.5 by ten groups of sources in 204 countries and the World, 2017 (McDuffie et al. 2021, bundled static dataset)                                                                                                                                                                                                                      | `ApiResponse<Pm25SourcesData>`                      |
| `GET`  | `/api/v1/co2-emissions`                            | Annual CO2 emissions since 1950 (total in Mt, per capita in t) for every country plus World, year-aligned arrays; provider failures answer `200` with `meta.stale: true` from the stored snapshot, or `502` without one                                                                                                                          | `ApiResponse<Co2EmissionsData>`                     |
| `GET`  | `/api/v1/deforestation/forest-area`                | Forest area (hectares) and as a share of land area for every country and the World, 1990 to the latest FAO year, year-aligned; FAO Global Forest Resources Assessment 2025 in `data.origin` (OWID)                                                                                                                                               |
| `GET`  | `/api/v1/deforestation/tree-cover-loss`            | Tree cover loss (hectares per year) by seven dominant causes for every country and the World since 2001, `null` = no value; WRI and Google DeepMind in `data.origin` (OWID, Global Forest Watch)                                                                                                                                                 |
| `GET`  | `/api/v1/wildfires/burned-area`                    | Hectares burned and share of land burned by country and the World, 2012 to the last complete year, year-aligned, `null` = no value; GWIS in `data.origin`, FAO land area in `data.landAreaOrigin` (GWIS through OWID, live)                                                                                                                      |
| `GET`  | `/api/v1/wildfires/year-to-date`                   | Hectares burned since January 1 by week (52) for every country and the World: latest year, year before, and the lowest and highest of the earlier years; `lastWeek` is the last week with data (GWIS through OWID, live)                                                                                                                         |
| `GET`  | `/api/v1/wildfires/land-cover`                     | Hectares burned in the World by type of land since 2002; a different satellite measurement from `burned-area` (GWIS through OWID, live)                                                                                                                                                                                                          |
| `GET`  | `/api/v1/wildfires/emissions`                      | CO2 released by wildfires (tonnes per year) by country and the World since 2003 (GWIS through OWID, live)                                                                                                                                                                                                                                        |
| `GET`  | `/api/v1/endangered-species/red-list`              | Species assessed by Red List category, overall and for eight taxonomic groups, plus the dataset identity (GBIF); IUCN credit, DOI and license in `data.origin`; the dataset license is checked on every read                                                                                                                                     |
| `GET`  | `/api/v1/endangered-species/living-planet-index`   | Living Planet Index 1970-2022 (1970 = 1) for the World and five regions with its confidence interval, `null` = no value (OWID, requested by entity name); WWF and ZSL credit in `data.origin`                                                                                                                                                    |
| `GET`  | `/api/v1/endangered-species/threatened-by-country` | Threatened mammals, birds, fish and plants per country for 2022, `null` = not reported; aggregates are dropped; IUCN, UNEP-WCMC and FishBase credits in `data.origins` (World Bank)                                                                                                                                                              |
| `GET`  | `/api/v1/energy-sources`                           | Electricity generation (TWh) by source since 2000 for every country plus World, year-aligned arrays (`null` = no value); Ember credit in `data.origin`; provider failures answer `200` with `meta.stale: true` from the stored snapshot, or `502` without one                                                                                    | `ApiResponse<EnergySourcesData>`                    |
| `GET`  | `/api/v1/global-temperature`                       | Annual temperature anomaly since 1940 (°C vs 1991-2020) for every country plus World, year-aligned arrays, plus `data.global` (World since 1850 vs 1861-1890 with 95% bounds); upstream credits in `data.origin` and `data.global.origin`; provider failures answer `200` with `meta.stale: true` from the stored snapshot, or `502` without one | `ApiResponse<GlobalTemperatureData>`                |
| `GET`  | `/api/v1/ocean-health/sea-surface-temperature`     | Daily sea surface temperature (°C, 60°S-60°N, ocean only) since 1979, calendar-day aligned, with the 1991-2020 climatology, latest and record days and the last 90 days; Copernicus Climate Pulse credit in `data.origin`                                                                                                                        |
| `GET`  | `/api/v1/ocean-health/sea-surface-anomaly`         | Annual sea surface temperature anomaly (°C vs 1861-1890) for World and both hemispheres with 95% bounds; the current partial year is never served                                                                                                                                                                                                |
| `GET`  | `/api/v1/ocean-health/ocean-heat-content`          | Ocean heat content of the World (10²² J) down to 700 m and 2000 m, one series per source, with NOAA NCEI and US EPA credits                                                                                                                                                                                                                      |
| `GET`  | `/api/v1/ocean-health/sea-level`                   | Global mean sea level anomaly (mm) per satellite mission, the published trend and the data end date; NOAA acknowledgment in `data.origin`                                                                                                                                                                                                        |
| `GET`  | `/api/v1/ocean-health/ocean-ph`                    | Ocean pH at Hawaii, monthly and rolling yearly average, date-aligned; Hawaii Ocean Time-series credit in `data.origin`                                                                                                                                                                                                                           |
| `GET`  | `/api/v1/glacier-melting/global-mass-change`       | Global glacier mass change per year, 2000-2023 (Gt, uncertainty as a 95% confidence interval, m w.e.), from the bundled GlaMBIE dataset (WGMS and ESA)                                                                                                                                                                                           |
| `GET`  | `/api/v1/glacier-melting/regions`                  | Glacier mass change per year of the 19 glacier regions, 2000-2023 (Gt and m w.e.), from the bundled GlaMBIE dataset                                                                                                                                                                                                                              |
| `GET`  | `/api/v1/glacier-melting/reference-glaciers`       | Annual and cumulative mass balance of the WGMS reference glaciers since 1970 (mm w.e.), with the number of glaciers per year (WGMS)                                                                                                                                                                                                              |
| `GET`  | `/api/v1/glacier-melting/sea-ice`                  | Daily Arctic and Antarctic sea ice extent since 1978 (million km²), calendar-day aligned, with the 1981-2010 average, the record low, the last 90 days, yearly minimum and maximum and September means (NSIDC Sea Ice Index)                                                                                                                     |
| `GET`  | `/api/v1/plastic-pollution/plastics-use`           | Plastics use per year, 1990-2019 (Mt), world, with the 13 applications of the last year (OECD)                                                                                                                                                                                                                                                   |
| `GET`  | `/api/v1/plastic-pollution/waste`                  | Plastic waste by end-of-life fate (recycled, incinerated, landfilled, mismanaged or littered), 2000-2019 (Mt), 16 regions (OECD)                                                                                                                                                                                                                 |
| `GET`  | `/api/v1/plastic-pollution/leakage`                | Plastic leaked to rivers, lakes and the ocean and their accumulated stock, 2000-2019, the 2019 leakage to the environment and the cited garbage patch and floating plastic figures (OECD, Lebreton et al., Kaandorp et al.)                                                                                                                      |
| `GET`  | `/api/v1/plastic-pollution/countries`              | Plastic pollution in 2020 by country: total, per person and plastic waste per person (Cottom et al. through OWID)                                                                                                                                                                                                                                |
| `GET`  | `/api/v1/plastic-pollution/outlook`                | Three scenarios to 2060 for plastics use, waste, leakage and stock, world (OECD)                                                                                                                                                                                                                                                                 |
| `GET`  | `/api/v1/reforestation/forest-composition`         | Planted and naturally regenerating forest area per year, 1990-2025 (hectares), World and about 180 countries (FAOSTAT, live)                                                                                                                                                                                                                     |
| `GET`  | `/api/v1/reforestation/forest-expansion`           | Forest expansion, afforestation and deforestation by country in the five FAO FRA 2025 reporting periods (hectares per year; no World row) (FAO through OWID, live)                                                                                                                                                                               |
| `GET`  | `/api/v1/reforestation/restoration`                | Restoration pledges and potential, forest carbon sink, recovery and tree count (cited figures) and the Potapov et al. net tree cover change 2000-2020 by country (bundled)                                                                                                                                                                       |
| `GET`  | `/api/v1/reforestation/mangroves`                  | Mangrove extent, gain and loss per year, 1985-2025 (km²), World and every country with data (Global Mangrove Watch v4.1.12, bundled)                                                                                                                                                                                                             |
| `GET`  | `/api/v1/water-footprint/products`                 | Static product dataset, with attribution in `meta` — optional `category` query filter (`food-beverages`, `textiles`, `technology`, `manufactured`, `digital-computing`, `vehicles`, `energy-extractives`)                                                                                                                                        | `ApiResponse<WaterFootprintProduct[]>`              |
| `GET`  | `/api/v1/waste-recycling`                          | World Bank What a Waste 3.0 dataset bundled with the API: municipal waste per country (2022, projections to 2050), treatment and composition shares (`null` = not reported, never 0), world totals and recycling summary. Calls no external service                                                                                              | `ApiResponse<WasteRecyclingData>`                   |
| `GET`  | `/api/v1/data-sources`                             | Catalog of the data sources in use (live providers with their upstream origins, and static datasets with their publications), declared by each module                                                                                                                                                                                            | `ApiResponse<DataSourcesCatalog>`                   |

---

## Environment Variables

Copy `.env.example` before running locally:

```bash
cp apps/api/.env.example apps/api/.env
```

| Variable                                     | Default                                                      | Description                                                                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                       | `3001`                                                       | Port the server listens on                                                                                                                                       |
| `NODE_ENV`                                   | `development`                                                | `development` \| `test` \| `production`                                                                                                                          |
| `CORS_ORIGIN`                                | `http://localhost:3000`                                      | Comma-separated list of exact allowed CORS origins — single origin is valid; no wildcards                                                                        |
| `CORS_ORIGIN_PATTERN`                        | —                                                            | Optional anchored regex (`^...$`) for pattern-based origins such as Vercel previews — empty/unset means no pattern                                               |
| `SWAGGER_ENABLED`                            | `false`                                                      | Enable OpenAPI/Swagger UI at `/api/docs` — set to `true` for local development                                                                                   |
| `OWID_GRAPHER_BASE_URL`                      | `https://ourworldindata.org/grapher`                         | OWID Grapher base URL; must not end with a trailing slash (Joi rejects trailing slashes at startup)                                                              |
| `OWID_API_BASE_URL`                          | `https://api.ourworldindata.org/v1`                          | OWID API v1 base URL; must not end with a trailing slash                                                                                                         |
| `OWID_HTTP_TIMEOUT_MS`                       | `10000`                                                      | Per-attempt HTTP timeout for OWID outbound requests in milliseconds (1 000–60 000)                                                                               |
| `OWID_CACHE_TTL_SECONDS`                     | `86400`                                                      | In-memory cache TTL for parsed OWID responses in seconds (60–604 800); converted to milliseconds for cache-manager                                               |
| `COPERNICUS_CLIMATE_PULSE_BASE_URL`          | `https://sites.ecmwf.int/data/climatepulse/data/series`      | Copernicus Climate Pulse base URL (daily sea surface temperature CSV); must not end with a trailing slash                                                        |
| `COPERNICUS_CLIMATE_PULSE_CACHE_TTL_SECONDS` | `21600`                                                      | In-memory cache TTL for the parsed Climate Pulse file, in seconds (60–86 400 = 1 day)                                                                            |
| `NOAA_LSA_BASE_URL`                          | `https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/slr` | NOAA Laboratory for Satellite Altimetry base URL (sea level CSV); must not end with a trailing slash                                                             |
| `NOAA_LSA_CACHE_TTL_SECONDS`                 | `604800`                                                     | In-memory cache TTL for the parsed NOAA LSA file, in seconds (3 600–2 592 000 = 30 days)                                                                         |
| `GBIF_BASE_URL`                              | `https://api.gbif.org/v1`                                    | GBIF API base URL (IUCN Red List checklist species counts); must not end with a trailing slash                                                                   |
| `GBIF_CACHE_TTL_SECONDS`                     | `86400`                                                      | In-memory cache TTL for the parsed GBIF counts, in seconds (3 600–604 800 = 7 days)                                                                              |
| `WORLD_BANK_BASE_URL`                        | `https://api.worldbank.org/v2`                               | World Bank Open Data API base URL (threatened species by country); must not end with a trailing slash                                                            |
| `WORLD_BANK_CACHE_TTL_SECONDS`               | `604800`                                                     | In-memory cache TTL for the parsed World Bank indicators, in seconds (3 600–2 592 000 = 30 days)                                                                 |
| `WGMS_BASE_URL`                              | `https://wgms.ch/data/faq`                                   | World Glacier Monitoring Service base URL (reference glacier mass balance CSV); must not end with a trailing slash                                               |
| `WGMS_CACHE_TTL_SECONDS`                     | `604800`                                                     | In-memory cache TTL for the parsed WGMS file, in seconds (3 600–2 592 000 = 30 days)                                                                             |
| `NSIDC_BASE_URL`                             | `https://noaadata.apps.nsidc.org/NOAA/G02135`                | NSIDC Sea Ice Index base URL (daily extent and climatology CSVs); must not end with a trailing slash                                                             |
| `NSIDC_CACHE_TTL_SECONDS`                    | `21600`                                                      | In-memory cache TTL for the parsed NSIDC files, in seconds (3 600–604 800 = 7 days)                                                                              |
| `FAOSTAT_BULK_BASE_URL`                      | `https://bulks-faostat.fao.org/production`                   | FAOSTAT bulk download base URL (Land Use zip with planted and naturally regenerating forest); must not end with a trailing slash                                 |
| `FAOSTAT_CACHE_TTL_SECONDS`                  | `604800`                                                     | In-memory cache TTL for the parsed FAOSTAT file, in seconds (3 600–2 592 000 = 30 days)                                                                          |
| `TRUST_PROXY_HOPS`                           | `0`                                                          | Number of trusted proxy hops (non-negative integer). `0` ignores `X-Forwarded-For` (local dev); Cloud Run uses `1`, set by the deploy workflow                   |
| `SNAPSHOT_BUCKET`                            | —                                                            | Optional GCS bucket name for provider snapshots (empty/unset = persistence disabled, behavior identical to before). Application Default Credentials only         |
| `SNAPSHOT_PREFIX`                            | —                                                            | Kebab-case object prefix of this environment (`production`, `development`); **required when `SNAPSHOT_BUCKET` is set** (a half-configured service fails at boot) |
| `INTERNAL_API_KEY`                           | —                                                            | Shared secret (min 32 chars; empty = unset). Required in production; requests without a matching `X-Internal-Api-Key` get `401` (except `GET /health`)           |

---

## Build

The API uses **webpack** via `NxAppWebpackPlugin` instead of the standard NestJS CLI. This bundles the application into a single output under `dist/` and generates a pruned `package.json` for deployment.

```bash
# Production build (default — NODE_ENV=production)
npx nx build api

# Development build (NODE_ENV=development, absolute source paths in source maps)
npx nx build api --configuration=development

# Development server (development build + watch + restart)
npx nx serve api
```

Build output: `apps/api/dist/`

---

## Testing

```bash
npx nx test api
```

- **Runner:** Jest with **SWC** compiler (`.spec.swcrc`) for fast TypeScript compilation
- **Test location:** `__tests__/` mirroring `src/` (e.g. `src/health/health.controller.ts` → `__tests__/health/health.controller.test.ts`)
- **Coverage thresholds:** 80% statements / functions / lines; branches threshold intentionally omitted — NestJS decorators compiled with SWC produce phantom branches that cannot be exercised by unit tests

---

## Deploy (Cloud Run)

`apps/api` deploys to two Google Cloud Run services via the root `Dockerfile` and `.github/workflows/deploy-api.yml`: `main` → `eco-metrics-api` (production) and `develop` → `eco-metrics-api-dev` (consumed by Vercel previews). The deploy is a reusable workflow with a `target` input (`production` | `development`), called by two jobs of `ci.yml`: `deploy-api-production` runs only after CI passes on the same commit, and `deploy-api-development` runs with the push, without waiting for CI. Before building, a change-detection step compares the commit being deployed with the commit of the image that is serving on the target's service and skips the build when no API inputs changed (`apps/api/**`, `packages/shared/**`, `Dockerfile`, `.dockerignore`, the deploy workflow and the root build manifests); when in doubt it deploys. A manual `workflow_dispatch` skips both the CI gate and change detection; `production` is accepted only from `main`. Deploys never cancel a running rollout; each target has its own concurrency group (`deploy-api-production`, `deploy-api-development`).

The image is multi-stage, based on `node:24-alpine` pinned by digest (`node:24-alpine@sha256:...`, the same multi-arch index digest in both stages) so builds are reproducible at the base level. Dependabot opens weekly `chore(deps)` PRs against `develop` for the digest and for the GitHub Actions versions (`.github/dependabot.yml`), and ignores Node major bumps on purpose (Node 24 LTS); it reads its config from the default branch, so it is active once the file is on `main`. The builder runs `HUSKY=0 npm ci`, `npx nx run api:prune`, and `npm ci --omit=dev` inside `apps/api/dist` from the pruned lockfile (the root `overrides` security pins are already resolved in it, so the install is reproducible). A CI step runs the same `npm ci --dry-run` so an inconsistent pruned lockfile fails CI instead of the deploy. The runtime stage removes the package managers bundled with the base image (npm, npx, corepack, yarn), which `node main.js` does not need, ships only the self-contained `dist` directory, runs as non-root `USER node`, exposes port `8080`, and starts with `CMD ["node", "main.js"]`.

Authentication uses Workload Identity Federation (OIDC) — no service-account JSON keys. Images are tagged by commit SHA and pushed to Artifact Registry; `google-github-actions/deploy-cloudrun@v3` deploys the target's service with a startup probe on `/api/v1/health`, scale-to-zero (`--min-instances=0`), and the env vars `NODE_ENV`, `CORS_ORIGIN`, `CORS_ORIGIN_PATTERN` (optional), `SWAGGER_ENABLED`, and `TRUST_PROXY_HOPS=1`, `SNAPSHOT_BUCKET` and `SNAPSHOT_PREFIX` (optional, only when the `SNAPSHOT_BUCKET` repository variable is set), plus `INTERNAL_API_KEY` mounted from the Secret Manager secret `internal-api-key` (Cloud Run injects `PORT`, so it is never set manually).

Required GitHub **variables** (Settings → Secrets and variables → Actions → Variables):

- `GCP_PROJECT_ID`
- `GCP_REGION`
- `WIF_PROVIDER`
- `WIF_SERVICE_ACCOUNT`
- `CORS_ORIGIN` (production) and `CORS_ORIGIN_DEV` (development) — each checked only for its own target

Optional GitHub **variables**:

- `CORS_ORIGIN_PATTERN` (production) and `CORS_ORIGIN_PATTERN_DEV` (development) — anchored regex for Vercel preview origins (e.g. `^https://eco-metrics-earth-[a-z0-9-]+\.vercel\.app$`); unset or empty means no pattern is passed to the service. Previews use the dev service, so only `CORS_ORIGIN_PATTERN_DEV` normally needs it

See [`docs/deploy/cloud-run.md`](../../docs/deploy/cloud-run.md) for the full GCP/gcloud/GitHub/Vercel runbook.

### Rate limiting and graceful shutdown

- **Per-instance limit:** the throttler uses in-memory storage. The limits (300 req / 60 s keyed, 30 req / 60 s anonymous) are enforced per Cloud Run instance, so the effective per-client limit scales with the number of instances and resets on cold start or scale-to-zero. This is accepted: it is abuse dampening, not a quota.
- **Client identity:** `req.ip` with `trust proxy` = `TRUST_PROXY_HOPS`. With `1` hop the rightmost `X-Forwarded-For` entry is the client; entries to its left are client-supplied and ignored. See the post-deploy verification in [`docs/deploy/cloud-run.md`](../../docs/deploy/cloud-run.md).
- **Rate-limit headers:** keyed requests get `X-RateLimit-Limit/Remaining/Reset` and `Retry-After`; anonymous ones get the same with an `-anonymous` suffix (`X-RateLimit-Remaining-anonymous`, `Retry-After-anonymous`).
- **Access control:** a global `InternalKeyGuard` answers `401` to every request without a valid `X-Internal-Api-Key` (constant-time comparison; the body never says whether the key was missing or wrong), including unknown paths. Only `GET /api/v1/health` (the Cloud Run startup probe) is marked `@AllowKeyless()`. `ThrottlerGuard` runs first, so anonymous callers get `401` up to 30 requests per minute and `429` after. Both Cloud Run services have a hard instance cap (`--max-instances=2` production, `1` development).
- **Shutdown:** `enableShutdownHooks()` makes `SIGTERM` stop the HTTP server, drain in-flight requests and exit. The OWID cache holds no handles, so it needs no shutdown hook.
- **E2E caveat:** `npm run e2e` spawns the API with `TRUST_PROXY_HOPS=1` and a fixed non-secret `INTERNAL_API_KEY`. If you start the API yourself and the wrapper adopts it, it keeps its own environment and `apps/web/e2e/rate-limit.spec.ts` fails with an actionable message. Stop your API, or start it with `TRUST_PROXY_HOPS=1 INTERNAL_API_KEY=<the constant in apps/web/e2e/utils/api-env.ts>`.

---

## Adding a New Eco-Category Module

See [AGENTS.md — Adding a new eco-category module](../../AGENTS.md#adding-a-new-eco-category-module-api) for the step-by-step guide:

1. Create `src/modules/<category>/` with `<category>.module.ts`, `<category>.controller.ts`, `<category>.service.ts`
2. Import the new module in `AppModule`
3. Write unit tests in `__tests__/<category>/`

## Regenerating the air quality datasets

`src/modules/air-quality/data/*.json` are generated from four downloaded files that are not committed (AQLI, SatPM and
McDuffie et al. 2021, all CC BY 4.0, plus the OWID place names):

```bash
npm run data:air-quality -- <folder> --retrieved YYYY-MM-DD
```

A monthly workflow (`.github/workflows/air-quality-data-check.yml`) opens an issue when a source changes. The files, their
URLs and the steps are in [Updating the datasets](../../docs/data-sources/air-quality.md#updating-the-datasets).

## Regenerating the waste dataset

`src/modules/waste-recycling/data/waste-recycling.json` is generated from the World Bank "What a Waste 3.0" country
workbook (CC BY 4.0, files last updated 2026-03-11). The workbook is not committed. Download it from
`https://datacatalogfiles.worldbank.org/ddh-published/0039597/DR0095901/What_a_Waste_3.0_COUNTRY_Dataset_&_Codebook.xlsx`
and run, from the repo root:

```bash
npm run data:waste-recycling -- <path-to-workbook.xlsx> --retrieved YYYY-MM-DD
```

The script reads the `Country dataset` and `Codebook` sheets by machine key (never by column letter) and fails when one
is missing. A blank group is `null`, reported groups are scaled to 100 and rounded with the largest-remainder method,
and the same workbook always gives byte-identical output. When the World Bank publishes a new release, update
`WASTE_SOURCE` in `scripts/lib/waste-recycling-source.mjs` and the `lastUpdated` in the API tests. A monthly workflow
(`.github/workflows/waste-data-check.yml`) opens an issue when a new edition or a revised workbook appears; see
[Updating the dataset](../../docs/data-sources/waste-recycling.md#updating-the-dataset).

## Regenerating the reforestation datasets

`src/modules/reforestation/data/reforestation-cited-figures.json` is edited by hand (every figure with its year and
origin, validated at startup). The other two files are generated:

```bash
# Global Mangrove Watch v4.1.12 (CC BY 4.0), from the Mangrove Atlas API; no key
npm run data:mangroves -- --retrieved YYYY-MM-DD

# Potapov et al. net tree cover change 2000-2020 (CC BY 4.0), from the Global Forest Watch Data API; needs a free key
GFW_API_KEY="$(cat <file>)" npm run data:reforestation -- --retrieved YYYY-MM-DD
```

Keep the GFW key in a local file outside the repository: it is read from the environment by the generator only, never
printed, never committed, never a CI secret and not an app environment variable. The same data always gives
byte-identical output. A monthly workflow (`.github/workflows/mangrove-data-check.yml`) opens an issue when Global
Mangrove Watch publishes a new version; see [Updating](../../docs/data-sources/reforestation.md#updating).
