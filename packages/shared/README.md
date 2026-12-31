# @eco-metrics/shared

Shared TypeScript types for the eco-metrics earth monorepo. Used by both `apps/web` and `apps/api`.

## Exports

### `ApiResponse<T>`

Generic wrapper for all BFF responses — a discriminated union on `success`. Both branches accept
an optional `meta` envelope (see [`ApiResponseMeta`](#apiresponsemeta)).

```typescript
export type ApiResponse<T> =
  | { success: true; data: T; status: number; meta?: ApiResponseMeta }
  | { success: false; error: string; status: number; meta?: ApiResponseMeta };
```

### `EcoCategory` / `ECO_CATEGORIES`

String union type and const map for the thirteen ecological categories.

```typescript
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
```

### `WaterFootprintCategory` / `WaterFootprintWaterType` / `WaterFootprintProduct` / `waterFootprintCategorySlugMap` / `waterFootprintWaterTypeLabels`

Types, slug map and display labels for the static water-footprint product dataset served by
the API (`GET /api/v1/water-footprint/products`). Dataset plan: `docs/planning/water-footprint.md`.

```typescript
type WaterFootprintCategory =
  | 'Food & Beverages'
  | 'Textiles'
  | 'Technology'
  | 'Manufactured'
  | 'Digital & Computing'
  | 'Vehicles'
  | 'Energy & Extractives';

// Measurement scope of the value. Entries of different water types are NOT
// directly comparable — see docs/data-sources/water-footprint.md.
type WaterFootprintWaterType =
  | 'blue' // fresh surface and groundwater only
  | 'green-blue' // rainwater + blue, pollution not counted
  | 'green-blue-grey' // rainwater + blue + dilution water for pollution
  | 'lifecycle-onsite' // LCA, direct water at the facility (scope 1)
  | 'lifecycle-total'; // LCA, on-site + water embodied in inputs and electricity

interface WaterFootprintProduct {
  product: string;
  category: WaterFootprintCategory;
  waterFootprintLiters: number | null; // null when the source reports zero or missing data
  unit: string; // functional unit (e.g. per kg, per unit)
  waterType: WaterFootprintWaterType; // required: what the value measures
  source: string;
  sourceUrl: string;
  methodology?: string;
}
```

### `Pm25Data` / `AirEmissionsData` / `LifeExpectancyData` / `Pm25ExposureData` / `Pm25SourcesData`

Wire types of the five air quality endpoints (`GET /api/v1/air-quality/*`), with the WHO guideline
(`WHO_PM25_GUIDELINE`), `EXTREME_PM25`, `AIR_POLLUTANT_IDS` and `PM25_SOURCE_IDS`. Series are
year-aligned and `null` means no value. PM2.5 is in µg/m³, emissions in thousand tonnes, years lost in
years per person and shares in percent.

### `GlacierGlobalMassChangeData` / `GlacierRegionsData` / `ReferenceGlaciersData` / `SeaIceData`

Wire types of the four glacier melting endpoints (`GET /api/v1/glacier-melting/global-mass-change`,
`/regions`, `/reference-glaciers` and `/sea-ice`). The GlaMBIE series are year-aligned from 2000 and
the WGMS series from 1970 (index `i` is `startYear + i`); the sea ice series are calendar-day
aligned, one 366-slot array per year, where `null` means no observation, never zero. Cumulative
sums, sea level equivalents, regional totals, ice thickness and percent changes are not carried: the
web derives them with the exported constants `GLACIER_GT_PER_MM_SEA_LEVEL` (362 Gt per mm of sea
level) and `ICE_TO_WATER_RATIO` (0.9). `SEA_ICE_HEMISPHERE_IDS` fixes the order `arctic`, `antarctic`.

### `PlasticsUseData` / `PlasticWasteData` / `PlasticLeakageData` / `PlasticCountriesData` / `PlasticOutlookData`

Wire types of the five plastic pollution endpoints (`GET /api/v1/plastic-pollution/plastics-use`,
`/waste`, `/leakage`, `/countries` and `/outlook`). The OECD series are year-aligned (index `i` is
`startYear + i`) in millions of tonnes and have no `null`; World is the sum of the 15 OECD regions
(`PLASTIC_REGION_IDS`, listed after `PLASTIC_WORLD_REGION_ID`), and `mismanaged` includes littered
plastic. The countries payload (Cottom et al. 2024 through Our World in Data) is in tonnes and
kilograms per person, where `null` means no value, never zero. Totals, shares, the leakage funnel,
ranks and map classes are not carried: the web derives them. `PLASTIC_FATE_IDS` and
`PLASTIC_SCENARIO_IDS` fix the stacking and scenario order.

### `ForestAreaData` / `TreeCoverLossData`

Wire types of the deforestation endpoints (`GET /api/v1/deforestation/forest-area` and
`GET /api/v1/deforestation/tree-cover-loss`), year-aligned like the other country payloads: index `i`
is `startYear + i`. Forest area is in hectares with its share of land area (FAO); tree cover loss is
in hectares per year by seven dominant drivers (`TREE_COVER_LOSS_DRIVER_IDS`, in stacking order),
where `null` means no value, never zero. Each payload carries its upstream `origin`.

```typescript
interface ForestAreaEntity extends CountryEntity {
  area: (number | null)[]; // hectares
  share: (number | null)[]; // % of land area
}

type TreeCoverLossEntity = CountryEntity & Record<TreeCoverLossDriverId, (number | null)[]>;
```

### `BurnedAreaData` / `BurnedAreaToDateData` / `BurnedLandCoverData` / `WildfireEmissionsData`

Wire types of the wildfires endpoints (`GET /api/v1/wildfires/burned-area`, `/year-to-date`,
`/land-cover` and `/emissions`). The yearly payloads are year-aligned (index `i` is `startYear + i`)
and end at the last complete year. `year-to-date` carries four cumulative curves of `WILDFIRE_WEEKS`
(52) values per place, where index `i` is week `i + 1`: the latest year, the year before, and the
lowest and highest of the earlier years. `BURNED_LAND_COVER_IDS` fixes the order of the types of
land. `null` means no value, never zero.

```typescript
interface BurnedAreaToDateEntity extends CountryEntity {
  current: (number | null)[]; // hectares since January 1, `null` after `lastWeek`
  previous: (number | null)[];
  low: (number | null)[];
  high: (number | null)[];
}
```

### `RedListData` / `LivingPlanetIndexData` / `ThreatenedByCountryData`

Wire types of the three endangered species endpoints (`GET /api/v1/endangered-species/red-list`,
`/living-planet-index` and `/threatened-by-country`). The payloads carry reported counts and
estimates only: no total and no percentage is served. `IUCN_CATEGORY_CODES` (`LC`, `NT`, `VU`, `EN`,
`CR`, `EW`, `EX`, `DD`), `SPECIES_GROUP_IDS` (eight taxonomic groups) and `THREATENED_GROUP_IDS`
(`mammals`, `birds`, `fish`, `plants`) fix the order of the entries. A category count is always a
number (`0` when empty); a Living Planet Index year without a value and a country group the provider
does not report are `null`, never zero.

```typescript
type IucnCategoryCounts = Record<IucnCategoryCode, number>;

type ThreatenedCountry = { code: string; name: string } & Record<ThreatenedGroupId, number | null>;
```

### `ForestCompositionData` / `ForestExpansionData` / `MangrovesData` / `RestorationData`

Wire types of the four reforestation endpoints (`GET /api/v1/reforestation/forest-composition`,
`/forest-expansion`, `/mangroves` and `/restoration`). Composition (FAOSTAT, hectares) and mangroves
(Global Mangrove Watch, km²) are year-aligned (index `i` is `startYear + i`); the expansion payload
(FAO FRA 2025 through Our World in Data, hectares per year) is aligned to
`periods`, not years (`FOREST_EXPANSION_PERIOD_IDS`: `1990-2000`, `2000-2010`, `2010-2015`,
`2015-2020`, `2020-2025`), and has no World entity. `null` means no value, never zero. Natural
expansion, shares, growth and the net mangrove change are derived by the web. `RestorationData`
holds the bundled cited figures (`CitedFigure` carries the origin of each) and the Potapov et al.
tree cover change (`TreeCoverChangeData`); it has no regional, marine or freshwater value.

### `MetricPoint` / `MetricSeries`

Time-series shape used by provider clients and BFF endpoints. A `MetricSeries` groups one or
more `MetricPoint` values by entity (country/region).

```typescript
interface MetricPoint {
  year: number;
  value: number | null;
}

interface MetricSeries {
  entityName: string;
  entityCode: string;
  points: MetricPoint[];
}
```

### `DataSourceAttribution`

Attribution metadata carried in API responses so the frontend can render source, license and
last-updated information without hard-coding provider details per page.

```typescript
interface DataSourceAttribution {
  provider: string;
  license: string;
  sourceUrl: string;
  lastUpdated: string;
}
```

### `ApiResponseMeta`

Optional metadata envelope for `ApiResponse<T>`; currently carries `DataSourceAttribution` and
`fetchedAt`.

```typescript
interface ApiResponseMeta {
  source: DataSourceAttribution;
  fetchedAt: string; // ISO 8601
}
```

## Usage

```typescript
import {
  ApiResponse,
  ApiResponseMeta,
  DataSourceAttribution,
  EcoCategory,
  ECO_CATEGORIES,
  MetricPoint,
  MetricSeries,
  WaterFootprintProduct,
} from '@eco-metrics/shared';
```

## Commands

```bash
npx nx build shared   # compile to dist/
npx nx test shared    # run unit tests
```

## TypeScript Config Notes

`tsconfig.lib.json` sets `emitDeclarationOnly: false` intentionally — this overrides the root `tsconfig.base.json` (`emitDeclarationOnly: true`) because the shared package emits full JS output to `dist/` when built as a standalone library. When consumed via the `@eco-metrics/shared` path alias (dev workflow), no compilation is needed.
