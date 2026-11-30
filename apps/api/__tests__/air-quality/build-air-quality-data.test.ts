import { EU27_ENTITY_CODE, type MetricSeries } from '@eco-metrics/shared';

import { ProviderDataError } from '../../src/common/errors/provider-error';
import { buildAirEmissionsData } from '../../src/modules/air-quality/air-emissions.service';
import { CEDS_ORIGIN, SATPM_ORIGIN } from '../../src/modules/air-quality/air-quality.constants';
import { buildPm25Data } from '../../src/modules/air-quality/pm25.service';

import { airEmissionsInput, pm25Input } from './helpers';

const worldOnly = (points: [number, number | null][]): MetricSeries[] => [
  {
    entityCode: 'OWID_WRL',
    entityName: 'World',
    points: points.map(([year, value]) => ({ year, value })),
  },
];

describe('buildPm25Data', () => {
  it('should align the fixture by year with World first and the regions left out', () => {
    const { data, lastUpdated } = buildPm25Data(pm25Input());

    expect(data).toMatchObject({
      startYear: 1998,
      endYear: 2024,
      unit: 'µg/m³',
      origin: SATPM_ORIGIN,
    });
    expect(data.entities[0]).toMatchObject({ code: 'OWID_WRL', iso2: null, name: 'World' });
    expect(data.entities.every(({ pm25 }) => pm25.length === 27)).toBe(true);
    expect(data.entities.map(({ code }) => code)).not.toContain('OWID_AFR');
    expect(data.entities.find(({ code }) => code === 'OWID_KOS')?.iso2).toBe('XK');
    expect(data.entities.find(({ code }) => code === 'ARG')?.pm25.at(-1)).toBe(14.5);
    expect(Date.parse(lastUpdated)).not.toBeNaN();
  });

  it('should keep a missing year as null', () => {
    const { data } = buildPm25Data({
      ...pm25Input(),
      pm25: worldOnly([
        [1998, 24.44],
        [2000, 25],
      ]),
    });

    expect(data.entities[0].pm25).toEqual([24.4, null, 25]);
  });

  it('should reject another unit', () => {
    const input = pm25Input();

    expect(() => buildPm25Data({ ...input, metadata: { ...input.metadata, unit: 'ppm' } })).toThrow(
      new ProviderDataError('PM2.5 indicator 1229362 has unit "ppm", expected "µg/m³"'),
    );
  });

  it('should reject a World series of a single year', () => {
    expect(() => buildPm25Data({ ...pm25Input(), pm25: worldOnly([[2024, 29.9]]) })).toThrow(
      'fewer than 2 years',
    );
  });
});

describe('buildAirEmissionsData', () => {
  it('should serve thousand tonnes with three significant digits and the EU27', () => {
    const { data } = buildAirEmissionsData(airEmissionsInput());
    const world = data.entities[0];

    expect(data).toMatchObject({
      startYear: 1950,
      endYear: 2022,
      unit: 'thousand tonnes',
      origin: CEDS_ORIGIN,
    });
    expect(data.pollutants.map(({ id }) => id)).toEqual(['so2', 'nox', 'bc', 'nh3']);
    expect(world.code).toBe('OWID_WRL');
    expect(world.so2[1979 - 1950]).toBe(141_000);
    expect(world.so2.at(-1)).toBe(73_500);
    expect(data.entities.find(({ code }) => code === EU27_ENTITY_CODE)).toMatchObject({
      iso2: null,
      name: 'European Union (27)',
    });
    expect(data.entities.map(({ code }) => code)).not.toContain('OWID_AFR');
  });

  it('should keep a blank as null and a reported zero as zero', () => {
    const input = airEmissionsInput();
    const { data } = buildAirEmissionsData({
      ...input,
      pollutants: {
        ...input.pollutants,
        so2: worldOnly([
          [1950, 0],
          [1951, null],
          [1952, 1234],
        ]),
      },
    });

    expect(data.entities[0].so2.slice(0, 3)).toEqual([0, null, 1.23]);
  });

  it('should reject another unit', () => {
    const input = airEmissionsInput();

    expect(() =>
      buildAirEmissionsData({ ...input, metadata: { ...input.metadata, unit: 'kg' } }),
    ).toThrow('has unit "kg", expected "tonnes"');
  });

  it('should reject a pollutant whose World series has a single year', () => {
    const input = airEmissionsInput();

    expect(() =>
      buildAirEmissionsData({
        ...input,
        pollutants: { ...input.pollutants, nh3: worldOnly([[2022, 1]]) },
      }),
    ).toThrow('fewer than 2 years of nh3');
  });
});
