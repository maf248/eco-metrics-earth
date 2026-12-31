import {
  BURNED_LAND_COVER_IDS,
  type BurnedLandCoverId,
  type MetricSeries,
} from '@eco-metrics/shared';

import {
  type BuildBurnedLandCoverInput,
  buildBurnedLandCoverData,
} from '../../src/modules/wildfires/burned-land-cover.service';
import { LAND_COVER_CHART } from '../../src/modules/wildfires/wildfires.constants';

import { LAND_COVER_SLUG, chartSeries, metadata, syntheticSeries } from './helpers';

function input(changes: Partial<BuildBurnedLandCoverInput> = {}): BuildBurnedLandCoverInput {
  return {
    covers: Object.fromEntries(
      BURNED_LAND_COVER_IDS.map((id) => [
        id,
        chartSeries(LAND_COVER_SLUG, LAND_COVER_CHART.columns[id]),
      ]),
    ) as Record<BurnedLandCoverId, MetricSeries[]>,
    metadata: metadata(LAND_COVER_SLUG),
    ...changes,
  };
}

describe('buildBurnedLandCoverData', () => {
  it('should align the five types of land of the world from 2002 in whole hectares', () => {
    const { data, lastUpdated } = buildBurnedLandCoverData(input());

    expect([data.startYear, data.endYear, data.unit]).toEqual([2002, 2025, 'hectares']);
    expect(Object.keys(data.world)).toEqual([...BURNED_LAND_COVER_IDS]);
    expect(BURNED_LAND_COVER_IDS.map((id) => data.world[id][23])).toEqual([
      142_168_860, 143_247_360, 24_596_578, 22_486_914, 428_480,
    ]);
    expect(lastUpdated).toBe('2026-12-10T21:30:59.000Z');
    expect(data).not.toHaveProperty('entities');
  });

  it('should leave out a year still in progress when the provider updated the data', () => {
    const { data } = buildBurnedLandCoverData(
      input({ metadata: metadata(LAND_COVER_SLUG, { updatedAt: '2025-12-10T00:00:00.000Z' }) }),
    );

    expect(data.endYear).toBe(2024);
    expect(data.world.savannas).toHaveLength(23);
  });

  it('should reject an unexpected unit', () => {
    expect(() =>
      buildBurnedLandCoverData(input({ metadata: metadata(LAND_COVER_SLUG, { unit: '%' }) })),
    ).toThrow('expected "hectares"');
  });

  it('should reject a response without World, and a type of land without its series', () => {
    const { covers } = input();
    const none = Object.fromEntries(BURNED_LAND_COVER_IDS.map((id) => [id, []]));

    expect(() =>
      buildBurnedLandCoverData(input({ covers: none as unknown as typeof covers })),
    ).toThrow('no complete year for World');
    expect(() =>
      buildBurnedLandCoverData(
        input({
          covers: { ...covers, forests: [syntheticSeries('OWID_WRL', 'World', [[2025, 1]])] },
        }),
      ),
    ).toThrow('(forests)');
  });
});
