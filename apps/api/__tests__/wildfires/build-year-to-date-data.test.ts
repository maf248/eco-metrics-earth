import type { BurnedAreaToDateEntity, MetricSeries } from '@eco-metrics/shared';

import { ProviderDataError } from '../../src/common/errors/provider-error';
import {
  type YearToDateResult,
  buildYearToDateData,
  yearColumns,
} from '../../src/modules/wildfires/year-to-date.service';

import { ALLOWED_CODES, WEEKLY_SLUG, chartSeries, metadata, syntheticSeries } from './helpers';

const YEARS = Array.from({ length: 15 }, (_, index) => 2012 + index);

function byYear(): Map<number, MetricSeries[]> {
  return new Map(
    YEARS.map((year) => [year, chartSeries(WEEKLY_SLUG, `_${year}_area_ha_cumulative`)]),
  );
}

function build(series: ReadonlyMap<number, MetricSeries[]> = byYear()): YearToDateResult {
  return buildYearToDateData({
    byYear: series,
    metadata: metadata(WEEKLY_SLUG),
    allowedCodes: ALLOWED_CODES,
  });
}

function entity({ data }: YearToDateResult, code: string): BurnedAreaToDateEntity {
  const found = data.entities.find((candidate) => candidate.code === code);
  if (!found) {
    throw new Error(`${code} is not in the payload`);
  }
  return found;
}

const weeks = (...values: (number | null)[]): [number, number | null][] =>
  values.map((value, index) => [index + 1, value]);

describe('yearColumns', () => {
  it('should pick the yearly columns by their year, ascending, and ignore the rest', () => {
    expect([
      ...yearColumns(['_2013_area_ha_cumulative', 'events', '_2012_area_ha_cumulative', '_20_x']),
    ]).toEqual([
      [2012, '_2012_area_ha_cumulative'],
      [2013, '_2013_area_ha_cumulative'],
    ]);
  });
});

describe('buildYearToDateData', () => {
  it('should ignore a 53rd week', () => {
    const world = (last: number) => [
      syntheticSeries('OWID_WRL', 'World', weeks(...Array.from({ length: last }, (_, i) => i))),
    ];
    const { data } = build(
      new Map([
        [2024, world(52)],
        [2025, world(53)],
        [2026, world(53)],
      ]),
    );

    expect(data.lastWeek).toBe(52);
    expect(data.entities[0].current).toHaveLength(52);
    expect(data.entities[0].current[51]).toBe(51);
  });

  it('should compare the latest year, up to its last week, with the year before', () => {
    const result = build();

    expect(result.data).toMatchObject({
      year: 2026,
      previousYear: 2025,
      firstYear: 2012,
      lastWeek: 49,
      unit: 'hectares',
    });
    const world = entity(result, 'OWID_WRL');
    expect(result.data.entities[0]).toBe(world);
    expect(world.current[48]).toBe(225_396_380);
    expect(world.current.slice(49)).toEqual([null, null, null]);
    expect(world.previous[51]).toBe(265_367_600);
    for (const { current, previous, low, high } of result.data.entities) {
      expect([current, previous, low, high].map(({ length }) => length)).toEqual([52, 52, 52, 52]);
    }
  });

  it('should give the lowest and highest value of the earlier years at each week', () => {
    const { low, high, previous } = entity(build(), 'OWID_WRL');
    const lastWeekOfEachYear = YEARS.slice(0, -1).map(
      (year) =>
        chartSeries(WEEKLY_SLUG, `_${year}_area_ha_cumulative`)
          .find(({ entityCode }) => entityCode === 'OWID_WRL')
          ?.points.find(({ year: week }) => week === 52)?.value ?? NaN,
    );

    expect(low[51]).toBe(Math.min(...lastWeekOfEachYear));
    expect(high[51]).toBe(Math.max(...lastWeekOfEachYear));
    previous.forEach((value, week) => {
      expect(value).toBeGreaterThanOrEqual(low[week] ?? Infinity);
      expect(value).toBeLessThanOrEqual(high[week] ?? -Infinity);
    });
  });

  it('should move to a new year as soon as it has World values', () => {
    const series = byYear().set(2027, [syntheticSeries('OWID_WRL', 'World', weeks(5, 9))]);
    const { data } = build(series);

    expect(data).toMatchObject({ year: 2027, previousYear: 2026, firstYear: 2012, lastWeek: 2 });
  });

  it('should keep the latest year while the column of the next one is empty', () => {
    const series = byYear().set(2027, [syntheticSeries('OWID_WRL', 'World', weeks(null, null))]);

    expect(build(series).data.year).toBe(2026);
  });

  it('should ignore blanks in the range and keep a week without any value as null', () => {
    const { low, high } = entity(
      build(
        new Map([
          [2024, [syntheticSeries('OWID_WRL', 'World', weeks(4, null, null))]],
          [2025, [syntheticSeries('OWID_WRL', 'World', weeks(2, 6, null))]],
          [2026, [syntheticSeries('OWID_WRL', 'World', weeks(1, 1, 1))]],
        ]),
      ),
      'OWID_WRL',
    );

    expect(low.slice(0, 3)).toEqual([2, 6, null]);
    expect(high.slice(0, 3)).toEqual([4, 6, null]);
  });

  it('should reject an unexpected unit, a missing World and a single year', () => {
    expect(() =>
      buildYearToDateData({
        byYear: byYear(),
        metadata: metadata(WEEKLY_SLUG, { unit: 'km²' }),
        allowedCodes: ALLOWED_CODES,
      }),
    ).toThrow('expected "hectares"');
    expect(() => build(new Map([[2026, []]]))).toThrow(ProviderDataError);
    expect(() =>
      build(new Map([[2026, [syntheticSeries('OWID_WRL', 'World', weeks(1, 2))]]])),
    ).toThrow('fewer than 2 years');
  });
});
