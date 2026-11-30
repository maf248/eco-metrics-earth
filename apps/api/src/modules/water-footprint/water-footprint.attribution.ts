import type { ApiResponseMeta } from '@eco-metrics/shared';

/**
 * Date the data file last changed. The dataset test pins the file's hash next to it, so a data
 * change cannot ship without reviewing this date.
 */
const WATER_FOOTPRINT_LAST_UPDATED = '2026-11-30T00:00:00.000Z';

/**
 * The values are compiled from many publications, so no upstream provider fits: the source is
 * the site. Each product cites its own publication, and a licensor when it has one.
 */
export const WATER_FOOTPRINT_META: ApiResponseMeta = {
  source: {
    provider: 'eco-metrics earth',
    license: 'Varies by source',
    sourceUrl: 'https://eco-metrics.earth/',
    lastUpdated: WATER_FOOTPRINT_LAST_UPDATED,
  },
  // A static dataset has no fetch: it is as fresh as its last change.
  fetchedAt: WATER_FOOTPRINT_LAST_UPDATED,
};
