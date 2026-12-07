import type {
  ApiResponseMeta,
  DataSourceOrigin,
  ForestCompositionData,
  ForestExpansionData,
  MangrovesData,
  RestorationData,
} from '@eco-metrics/shared';

/**
 * Small payloads shaped like the four reforestation endpoints. The numbers are trimmed from the
 * real ones (World planted 191.7 to 314.4 million hectares in the full series).
 */

const FAO_ORIGIN: DataSourceOrigin = {
  producer: 'Food and Agriculture Organization of the United Nations',
  title: 'FAOSTAT: Land, Inputs and Sustainability: Land Use',
  url: 'https://www.fao.org/faostat/en/#data/RL',
  license: { name: 'CC BY 4.0', url: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en' },
  notice: 'FAO. 2026. FAOSTAT. Licence: CC-BY-4.0.',
  disclaimer: 'The FAO does not endorse this site.',
};

const FRA_ORIGIN: DataSourceOrigin = {
  ...FAO_ORIGIN,
  title: 'Global Forest Resources Assessment 2025',
  url: 'https://www.fao.org/forest-resources-assessment/en',
};

const GMW_ORIGIN: DataSourceOrigin = {
  producer: 'Global Mangrove Watch',
  title: 'Global Mangrove Watch v4.1.12',
  url: 'https://doi.org/10.5281/zenodo.21346457',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  notice: 'Global Mangrove Watch (2026).',
  citation: 'Global Mangrove Watch (2026), v4.1.12.',
};

const POTAPOV_ORIGIN: DataSourceOrigin = {
  producer: 'Potapov et al.',
  title: 'Net tree cover change from height 2000 to 2020',
  url: 'https://data.globalforestwatch.org/',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  notice: 'Accessed through Global Nature Watch.',
  citation: 'Potapov et al. (2022).',
};

const cited = (producer: string, name: string, url: string): DataSourceOrigin => ({
  producer,
  title: producer,
  url,
  license: { name, url },
  notice: 'Figure cited from the source, not modified',
});

export const COMPOSITION_META: ApiResponseMeta = {
  source: {
    provider: 'FAOSTAT (Food and Agriculture Organization of the United Nations)',
    license: 'CC BY 4.0',
    sourceUrl: 'https://www.fao.org/faostat/',
    lastUpdated: '2026-10-02',
  },
  fetchedAt: '2026-12-06T00:00:00.000Z',
};

export const COMPOSITION: ForestCompositionData = {
  startYear: 1990,
  endYear: 1993,
  unit: 'hectares',
  dataset: { name: 'FAOSTAT Land, Inputs and Sustainability: Land Use', version: '2026-10-02' },
  origin: FAO_ORIGIN,
  entities: [
    {
      code: 'OWID_WRL',
      iso2: null,
      name: 'World',
      planted: [191_684_030, 195_000_000, 200_000_000, 205_000_000],
      natural: [4_151_049_010, 4_140_000_000, 4_130_000_000, 4_120_000_000],
    },
    {
      code: 'BRA',
      iso2: 'BR',
      name: 'Brazil',
      planted: [5_000_000, null, 6_000_000, 7_000_000],
      natural: [500_000_000, null, 495_000_000, 490_000_000],
    },
    {
      code: 'LUX',
      iso2: 'LU',
      name: 'Luxembourg',
      planted: [20_000, 20_000, 21_000, 21_000],
      natural: [66_000, 66_000, 65_000, 65_000],
    },
  ],
};

export const EXPANSION_META: ApiResponseMeta = {
  source: {
    provider: 'Our World in Data',
    license: 'CC BY 4.0',
    sourceUrl: 'https://ourworldindata.org/',
    lastUpdated: '2025-12-05',
  },
  fetchedAt: '2026-12-06T00:00:00.000Z',
};

/** Order of the arrays: 1990-2000, 2000-2010, 2010-2015, 2015-2020, 2020-2025. */
export const EXPANSION: ForestExpansionData = {
  unit: 'hectares per year',
  periods: [
    { id: '1990-2000', startYear: 1990, endYear: 2000 },
    { id: '2000-2010', startYear: 2000, endYear: 2010 },
    { id: '2010-2015', startYear: 2010, endYear: 2015 },
    { id: '2015-2020', startYear: 2015, endYear: 2020 },
    { id: '2020-2025', startYear: 2020, endYear: 2025 },
  ],
  dataset: { name: 'FAO FRA 2025 table 1d', version: '2025-12-05' },
  origin: FRA_ORIGIN,
  entities: [
    {
      code: 'CHN',
      iso2: 'CN',
      name: 'China',
      expansion: [2_000_000, 3_000_000, 2_500_000, 2_000_000, 1_500_000],
      afforestation: [1_000_000, 2_000_000, 2_200_000, 1_800_000, 1_000_000],
      deforestation: [500_000, 400_000, 300_000, 200_000, 100_000],
    },
    {
      code: 'BRA',
      iso2: 'BR',
      name: 'Brazil',
      expansion: [100_000, 50_000, 0, 0, 0],
      afforestation: [80_000, 40_000, 0, 0, 0],
      deforestation: [6_433_770, 5_023_190, 1_915_700, 2_628_410, 3_256_050],
    },
    {
      code: 'LUX',
      iso2: 'LU',
      name: 'Luxembourg',
      expansion: [null, null, 400, 400, 300],
      afforestation: [null, null, 500, null, 100],
      deforestation: [null, null, 10, 10, null],
    },
    {
      code: 'IND',
      iso2: 'IN',
      name: 'India',
      expansion: [1_000_000, 1_000_000, 1_000_000, 1_000_000, 900_000],
      afforestation: [500_000, 500_000, 500_000, 500_000, 400_000],
      deforestation: [null, null, null, null, null],
    },
  ],
};

export const MANGROVES_META: ApiResponseMeta = {
  source: {
    provider: 'Global Mangrove Watch',
    license: 'CC BY 4.0',
    sourceUrl: 'https://www.globalmangrovewatch.org/',
    lastUpdated: '2026-12-06',
  },
  fetchedAt: '2026-12-06T00:00:00.000Z',
};

export const MANGROVES: MangrovesData = {
  startYear: 1985,
  endYear: 1989,
  unit: 'square kilometres',
  dataset: { name: 'Global Mangrove Watch', version: 'v4.1.12' },
  origin: GMW_ORIGIN,
  entities: [
    {
      code: 'OWID_WRL',
      iso2: null,
      name: 'World',
      extent: [146_806.44, 146_792.9, 146_891.35, 146_800, 146_800],
      gain: [0, null, 158.94, 10, 20],
      loss: [0, null, 60.5, 100.5, 20],
    },
    {
      code: 'BRA',
      iso2: 'BR',
      name: 'Brazil',
      extent: [10_000, 10_005, null, 10_010, 10_000],
      gain: [0, 5, null, 5, 0],
      loss: [0, 0, null, 0, 10],
    },
  ],
  restoration: {
    year: 2020,
    restorableHectares: 818_309.04,
    restorablePercent: 5.56,
    potentialScore: 68,
  },
};

export const RESTORATION_META: ApiResponseMeta = {
  source: {
    provider: 'Potapov et al. (through Global Nature Watch) and cited publications',
    license: "CC BY 4.0 for the tree cover dataset; cited figures under their publishers' terms",
    sourceUrl: 'https://www.globalforestwatch.org/',
    lastUpdated: '2026-12-06',
  },
  fetchedAt: '2026-12-06T00:00:00.000Z',
};

export const RESTORATION: RestorationData = {
  fra: {
    origin: FRA_ORIGIN,
    values: [
      { measure: 'expansion', period: '2015-2025', millionHectaresPerYear: 6.78 },
      { measure: 'expansion', period: '2000-2015', millionHectaresPerYear: 9.88 },
      { measure: 'deforestation', period: '2015-2025', millionHectaresPerYear: 10.9 },
      { measure: 'deforestation', period: '1990-2000', millionHectaresPerYear: 17.6 },
      { measure: 'netLoss', period: '2015-2025', millionHectaresPerYear: 4.12 },
      { measure: 'netLoss', period: '1990-2000', millionHectaresPerYear: 10.7 },
    ],
  },
  pledges: {
    origin: cited(
      'UNEP, FAO and the CBD Secretariat',
      'Publisher terms (UNEP)',
      'https://www.unep.org/',
    ),
    documentedMillionHectares: 252,
    documentedCountries: 149,
    pledgedMillionHectares: 1000,
    documentedShare: 0.25,
    largestCountry: { name: 'China', code: 'CHN', millionHectares: 127.4 },
    bonnChallenge: { millionHectares: 350, year: 2030 },
    reportDate: '2026-10-29',
  },
  potential: {
    origin: cited(
      'Williams et al.',
      'CC BY-NC-ND 4.0',
      'https://creativecommons.org/licenses/by-nc-nd/4.0/',
    ),
    millionHectares: 215,
    gigatonnesCarbon: 23.4,
    gigatonnesCarbonRange: [21.1, 25.7],
    years: 30,
    topCountriesShare: 0.52,
    topCountries: ['Brazil', 'Indonesia', 'China', 'Mexico', 'Colombia'],
  },
  carbon: {
    origin: cited(
      'Harris et al.',
      'Publisher terms (Springer Nature)',
      'https://doi.org/10.1038/s41558-020-00976-6',
    ),
    grossRemovals: 15.6,
    grossEmissions: 8.1,
    netSink: 7.6,
    startYear: 2001,
    endYear: 2019,
    removalsUncertainty: 49,
  },
  recovery: {
    origin: cited(
      'Poorter et al.',
      'Publisher terms (AAAS)',
      'https://doi.org/10.1126/science.abh3629',
    ),
    percent: 78,
    percentRange: [33, 100],
    years: 20,
  },
  plantations: {
    origin: cited(
      'Lewis et al.',
      'Publisher terms (Springer Nature)',
      'https://doi.org/10.1038/d41586-019-01026-8',
    ),
    plantationShare: 0.45,
    naturalForestGigatonnesCarbon: 42,
    pledgedMixGigatonnesCarbon: 16,
    year: 2100,
  },
  trees: {
    origin: cited(
      'Crowther et al.',
      'Publisher terms (Springer Nature)',
      'https://doi.org/10.1038/nature14967',
    ),
    trees: 3_040_000_000_000,
    perPerson: 422,
    declinePercent: 46,
  },
  treeCoverChange: {
    dataset: { name: 'umd_adm0_net_tree_cover_change_from_height', version: 'v202503' },
    startYear: 2000,
    endYear: 2020,
    unit: 'hectares',
    origin: POTAPOV_ORIGIN,
    globalGain: 130_852_614,
    globalLoss: 231_423_755,
    globalNet: -100_571_141,
    netGainCountries: 2,
    countries: [
      {
        code: 'BRA',
        name: 'Brazil',
        extent2000: 400_000_000,
        gain: 10_000_000,
        loss: 60_000_000,
        net: -50_000_000,
      },
      {
        code: 'CHN',
        name: 'China',
        extent2000: 150_000_000,
        gain: 50_000_000,
        loss: 20_000_000,
        net: 30_000_000,
      },
      {
        code: 'IND',
        name: 'India',
        extent2000: 60_000_000,
        gain: 8_000_000,
        loss: 5_000_000,
        net: 3_000_000,
      },
      { code: 'MLT', name: 'Malta', extent2000: 90_000, gain: 5_000, loss: 1_000, net: 4_000 },
      { code: 'NRU', name: 'Nauru', extent2000: 100_000, gain: 1_000, loss: 1_000, net: 0 },
      {
        code: 'LUX',
        name: 'Luxembourg',
        extent2000: 100_000,
        gain: 1_000,
        loss: 2_000,
        net: -1_000,
      },
    ],
  },
};
