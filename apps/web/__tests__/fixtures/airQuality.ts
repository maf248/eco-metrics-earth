import type {
  AirEmissionsData,
  ApiResponseMeta,
  DataSourceOrigin,
  LifeExpectancyData,
  Pm25Data,
  Pm25ExposureData,
  Pm25SourceId,
  Pm25SourcesData,
} from '@eco-metrics/shared';

const origin = (title: string): DataSourceOrigin => ({
  producer: `${title} producer`,
  title,
  url: `https://example.org/${title}`,
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
});

const meta = (provider: string, lastUpdated: string): ApiResponseMeta => ({
  source: { provider, license: 'CC BY 4.0', sourceUrl: 'https://example.org', lastUpdated },
  fetchedAt: '2026-11-30T00:00:00.000Z',
});

export const OWID_META = meta('Our World in Data', '2026-08-12T00:00:00.000Z');
export const AQLI_META = meta('EPIC', '2025-08-26');
export const SATPM_META = meta('SatPM', '2026-09-22');
export const SOURCES_META = meta('McDuffie et al.', '2021-06-14');

const WORLD = { code: 'OWID_WRL', iso2: null, name: 'World' };
const ARG = { code: 'ARG', iso2: 'AR', name: 'Argentina' };
const HKG = { code: 'HKG', iso2: 'HK', name: 'Hong Kong' };
const HUN = { code: 'HUN', iso2: 'HU', name: 'Hungary' };
const IND = { code: 'IND', iso2: 'IN', name: 'India' };
const ISL = { code: 'ISL', iso2: 'IS', name: 'Iceland' };
const NRU = { code: 'NRU', iso2: 'NR', name: 'Nauru' };

export const PM25_FIXTURE: Pm25Data = {
  startYear: 2022,
  endYear: 2024,
  unit: 'µg/m³',
  dataset: { name: 'SatPM', version: '2026' },
  origin: origin('SatPM V5'),
  entities: [
    { ...WORLD, pm25: [36, 33, 30] },
    { ...ARG, pm25: [14, null, 14.5] },
    { ...HKG, pm25: [20, 19, 18] },
    { ...HUN, pm25: [20, 15, 10] },
    { ...IND, pm25: [40, 45, 50] },
    { ...ISL, pm25: [5.1, 5, 4.6] },
    { ...NRU, pm25: [5, 5, 5] },
  ],
};

export const LIFE_EXPECTANCY_FIXTURE: LifeExpectancyData = {
  startYear: 2022,
  endYear: 2023,
  dataset: { title: 'AQLI 2025', citation: 'EPIC 2025' },
  entities: [
    { ...WORLD, population: 8_000_000_000, yearsLost: [2, 1.87] },
    { ...ARG, population: 46_000_000, yearsLost: [0.7, 0.71] },
    { ...HUN, population: 9_600_000, yearsLost: [0.6, 0.04] },
    { ...IND, population: 1_400_000_000, yearsLost: [3.6, 3.53] },
    { ...ISL, population: 380_000, yearsLost: [0, 0] },
  ],
};

export const EXPOSURE_FIXTURE: Pm25ExposureData = {
  startYear: 2022,
  endYear: 2024,
  dataset: { title: 'SatPM summaries', citation: 'SatPM' },
  aboveGuideline: [99.7, 99.6, 99.5],
  aboveExtreme: [34.2, 34, 33.9],
};

export const EMISSIONS_FIXTURE: AirEmissionsData = {
  startYear: 2020,
  endYear: 2022,
  unit: 'thousand tonnes',
  dataset: { name: 'CEDS', version: '2025' },
  origin: origin('CEDS'),
  pollutants: [
    { id: 'so2', name: 'Sulfur dioxide (SO₂)' },
    { id: 'nox', name: 'Nitrogen oxides (NOₓ)' },
    { id: 'bc', name: 'Black carbon (soot)' },
    { id: 'nh3', name: 'Ammonia (NH₃)' },
  ],
  entities: [
    {
      ...WORLD,
      so2: [141_000, 80_000, 73_500],
      nox: [100, 100, 99.9],
      bc: [1, 1, 1],
      nh3: [60_000, 61_000, 64_000],
    },
    {
      code: 'OWID_EU27',
      iso2: null,
      name: 'European Union (27)',
      so2: [20_000, 5_000, 1_200],
      nox: [1, 1, 1],
      bc: [1, 1, 1],
      nh3: [1, 1, 1],
    },
    {
      ...NRU,
      so2: [0, 0, 0],
      nox: [0.2, null, null],
      bc: [0.1, 0.1, 0.1],
      nh3: [0.3, 0.25, 0.21],
    },
    {
      code: 'USA',
      iso2: 'US',
      name: 'United States',
      so2: [30_000, 10_000, 1_800],
      nox: [1, 1, 1],
      bc: [1, 1, 1],
      nh3: [1, 1, 1],
    },
  ],
};

const shares = (values: Partial<Record<Pm25SourceId, number>>): Record<Pm25SourceId, number> => ({
  homes: 0,
  windblownDust: 0,
  industry: 0,
  energy: 0,
  otherDust: 0,
  agriculture: 0,
  transport: 0,
  waste: 0,
  fires: 0,
  other: 0,
  ...values,
});

export const SOURCES_FIXTURE: Pm25SourcesData = {
  year: 2017,
  dataset: { title: 'Source contributions', citation: 'McDuffie 2021' },
  sources: [
    { id: 'homes', name: 'Homes', description: 'Fuels burned at home' },
    { id: 'windblownDust', name: 'Desert dust', description: 'Dust lifted by the wind' },
    { id: 'industry', name: 'Industry', description: 'Factories' },
    { id: 'energy', name: 'Power plants', description: 'Electricity and heat' },
    { id: 'otherDust', name: 'Human-made dust', description: 'Roads and building work' },
    { id: 'agriculture', name: 'Farming', description: 'Manure and fertilizer' },
    { id: 'transport', name: 'Transport', description: 'Vehicles and ships' },
    { id: 'waste', name: 'Burning waste', description: 'Trash burned in the open' },
    { id: 'fires', name: 'Fires', description: 'Forest fires' },
    { id: 'other', name: 'Other and unexplained', description: 'The rest' },
  ],
  entities: [
    { ...WORLD, shares: shares({ homes: 30, agriculture: 10, other: 60 }) },
    { ...ARG, shares: shares({ agriculture: 70, homes: 30 }) },
  ],
};
