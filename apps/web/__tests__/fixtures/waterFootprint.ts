import type { ApiResponseMeta, WaterFootprintProduct } from '@eco-metrics/shared';

export const WATER_FOOTPRINT_PRODUCT: WaterFootprintProduct = {
  product: 'Apples',
  category: 'Food & Beverages',
  waterFootprintLiters: 180.1,
  unit: 'per kg',
  waterType: 'blue',
  source: 'Poore & Nemecek (2018), Science',
  sourceUrl: 'https://ourworldindata.org/grapher/water-withdrawals-per-kg-poore',
  methodology: 'Freshwater withdrawals per kg of final product.',
};

export const WATER_FOOTPRINT_META: ApiResponseMeta = {
  source: {
    provider: 'eco-metrics earth',
    license: 'Varies by source',
    sourceUrl: 'https://eco-metrics.earth/',
    lastUpdated: '2026-11-30T00:00:00.000Z',
  },
  fetchedAt: '2026-11-30T00:00:00.000Z',
};
