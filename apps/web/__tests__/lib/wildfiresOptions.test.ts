import { buildBurnedAreaMapOption, formatBurnedMapTooltip } from '@/lib/burnedAreaMapOption';
import { buildToDateOption, buildToDateSentence, rangeLabel } from '@/lib/burnedAreaToDate';
import { latestLandCoverShares } from '@/lib/burnedLandCover';
import { segmentsText } from '@/lib/textSegments';
import { buildWildfireBarsOption } from '@/lib/wildfireBarsOption';
import { formatMillionTonnes } from '@/lib/wildfireEmissions';

import {
  BURNED_AREA_FIXTURE,
  LAND_COVER_FIXTURE,
  placeIn,
  YEAR_TO_DATE_FIXTURE,
} from '../fixtures/wildfires';

type Json = Record<string, never>;
/** Reads a nested value of an option without a cast at every use. */
const at = (option: unknown, ...path: (string | number)[]): unknown =>
  path.reduce<unknown>((value, key) => (value as Json)[key as string], option);
const tooltip = (option: unknown, params: unknown): string =>
  (at(option, 'tooltip', 'formatter') as (value: unknown) => string)(params);

describe('buildBurnedAreaMapOption', () => {
  const regions = [
    { key: 'ESP', code: 'ESP', name: 'Spain' },
    { key: 'ASM', code: 'ASM', name: 'American Samoa' },
    { key: 'ALA', code: 'ALA', name: 'Aland' },
    { key: 'region:X', code: null, name: 'X' },
  ];
  const build = (measure: 'share' | 'area') =>
    buildBurnedAreaMapOption({
      regions,
      data: BURNED_AREA_FIXTURE,
      measure,
      year: 2025,
      selectedCode: 'ESP',
    });

  it('should color a reported zero and leave a missing value inert', () => {
    const items = at(build('share'), 'series', 0, 'data') as { value: number; silent?: boolean }[];

    expect(items.map(({ value }) => value)).toEqual([0.79, 0, Number.NaN, Number.NaN]);
    expect(items.map(({ silent }) => silent)).toEqual([undefined, undefined, true, true]);
  });

  it('should switch the values and the text alternative with the measure', () => {
    const option = build('area');

    expect(at(option, 'series', 0, 'data', 0, 'value')).toBe(397_253);
    expect(at(option, 'aria', 'label', 'description')).toContain('hectares burned in 2025');
    expect(at(build('share'), 'aria', 'label', 'description')).toContain('share of land burned');
  });

  it('should mark only the selected place', () => {
    expect(at(build('share'), 'series', 0, 'data', 0, 'selected')).toBe(true);
    expect(at(build('share'), 'series', 0, 'data', 1, 'selected')).toBe(false);
  });

  it('should show both measures in the tooltip and nothing without a value', () => {
    const option = build('share');

    expect(tooltip(option, { data: at(option, 'series', 0, 'data', 0) })).toBe(
      '<strong>Spain</strong> · 2025<br/>0.79% of its land<br/>397,253 hectares',
    );
    expect(tooltip(option, { data: at(option, 'series', 0, 'data', 3) })).toBe('');
    expect(tooltip(option, {})).toBe('');
  });

  it('should escape names and skip missing measures', () => {
    expect(formatBurnedMapTooltip('<b>', { area: null, share: null }, 2025)).toBe(
      '<strong>&lt;b&gt;</strong> · 2025',
    );
  });
});

describe('buildWildfireBarsOption', () => {
  const option = buildWildfireBarsOption({
    startYear: 2023,
    endYear: 2025,
    values: [1, null, 0],
    unit: 'million tonnes',
    name: 'the CO2 released by wildfires in Canada',
    formatYear: (index) => `value ${index}`,
  });

  it('should start at zero and keep a missing year without a bar', () => {
    expect(at(option, 'yAxis', 'min')).toBe(0);
    expect(at(option, 'series', 0, 'data')).toEqual([1, null, 0]);
  });

  it('should print the value of a year, or that it has no data', () => {
    expect(tooltip(option, [{ dataIndex: 2 }])).toBe('2025<br/><strong>value 2</strong>');
    expect(tooltip(option, { dataIndex: 1 })).toBe('2024<br/><strong>No data</strong>');
  });

  it('should describe the place, the years and the unit', () => {
    expect(at(option, 'aria', 'label', 'description')).toBe(
      'Bars of the CO2 released by wildfires in Canada for each year from 2023 to 2025, in million tonnes. The data table below lists every year.',
    );
  });
});

describe('year so far', () => {
  const world = placeIn(YEAR_TO_DATE_FIXTURE, 'OWID_WRL');
  const spain = placeIn(YEAR_TO_DATE_FIXTURE, 'ESP');
  const option = buildToDateOption(YEAR_TO_DATE_FIXTURE, spain);

  it('should stop the latest year at its last week and complete the year before', () => {
    const current = at(option, 'series', 0, 'data') as (number | null)[];

    expect(at(option, 'series', 0, 'name')).toBe('2026');
    expect(current).toHaveLength(52);
    expect(current[48]).toBeCloseTo(262.834);
    expect(current.slice(49)).toEqual([null, null, null]);
    expect(at(option, 'series', 1, 'name')).toBe('2025');
    expect(at(option, 'series', 1, 'data', 51)).toBeCloseTo(397.253);
  });

  it('should draw the range of the earlier years as a muted band', () => {
    expect(at(option, 'series', 3, 'name')).toBe('2012–2025 range');
    expect(at(option, 'series', 3, 'muted')).toBe(true);
    expect(rangeLabel({ year: 2013, previousYear: 2012, firstYear: 2012 })).toBe('2012 range');
  });

  it('should label the axis with the month that starts in each week', () => {
    const format = at(option, 'xAxis', 'axisLabel', 'formatter') as (
      week: string,
      index: number,
    ) => string;
    const interval = at(option, 'xAxis', 'axisLabel', 'interval') as (index: number) => boolean;
    const tick = at(option, 'xAxis', 'axisTick', 'interval') as (index: number) => boolean;
    const labels = Array.from({ length: 52 }, (_, index) => format('', index)).filter(Boolean);

    expect(labels).toHaveLength(12);
    expect(format('1', 0)).toBe('Jan');
    expect(format('5', 4)).toBe('Feb');
    expect(interval(4)).toBe(true);
    expect(tick(5)).toBe(false);
  });

  it('should name the week, both years and the range in the tooltip', () => {
    expect(tooltip(option, [{ dataIndex: 48 }])).toBe(
      'Week 49<br/>2026: <strong>262,834 hectares</strong><br/>2025: 397,253 hectares<br/>2012–2025 range: 44,374 hectares to 397,253 hectares',
    );
    expect(tooltip(option, { dataIndex: 49 })).toContain('2026: <strong>No data</strong>');
  });

  it('should say that a week without a range has no data', () => {
    const empty = Array.from({ length: 52 }, () => null);
    const blank = buildToDateOption(YEAR_TO_DATE_FIXTURE, { ...spain, low: empty, high: empty });

    expect(tooltip(blank, { dataIndex: 0 })).toContain('2012–2025 range: No data');
  });

  it('should state both years at the last week', () => {
    expect(segmentsText(buildToDateSentence(YEAR_TO_DATE_FIXTURE, world) ?? [])).toBe(
      'World: by week 49, 225 million hectares had burned in 2026 and 254 million hectares in 2025.',
    );
  });

  it('should leave out what is missing from the sentence', () => {
    const empty = Array.from({ length: 52 }, () => null);

    expect(
      segmentsText(buildToDateSentence(YEAR_TO_DATE_FIXTURE, { ...spain, previous: empty }) ?? []),
    ).toBe('Spain: by week 49, 262,834 hectares had burned in 2026.');
    expect(buildToDateSentence(YEAR_TO_DATE_FIXTURE, { ...spain, current: empty })).toBeUndefined();
  });
});

describe('latestLandCoverShares', () => {
  it('should split the latest year over the total, other land included', () => {
    const latest = latestLandCoverShares(LAND_COVER_FIXTURE);

    expect(latest?.year).toBe(2025);
    expect(latest?.shares.map(({ id, percent }) => [id, Math.round(percent * 10) / 10])).toEqual([
      ['savannas', 42.7],
      ['shrublandsGrasslands', 43],
      ['forests', 7.4],
      ['croplands', 6.8],
      ['other', 0.1],
    ]);
  });

  it('should fall back to the last year with every value', () => {
    const forests = [...LAND_COVER_FIXTURE.world.forests.slice(0, -1), null];

    expect(
      latestLandCoverShares({
        ...LAND_COVER_FIXTURE,
        world: { ...LAND_COVER_FIXTURE.world, forests },
      })?.year,
    ).toBe(2024);
  });

  it('should give nothing when no year has data', () => {
    const none = LAND_COVER_FIXTURE.world.forests.map(() => null);

    expect(
      latestLandCoverShares({
        ...LAND_COVER_FIXTURE,
        world: {
          savannas: none,
          shrublandsGrasslands: none,
          forests: none,
          croplands: none,
          other: none,
        },
      }),
    ).toBeUndefined();
  });
});

describe('formatMillionTonnes', () => {
  it('should never print zero for a real amount', () => {
    expect(formatMillionTonnes(4_620_358_700)).toBe('4,620');
    expect(formatMillionTonnes(741_203_200)).toBe('741');
    expect(formatMillionTonnes(120)).toBe('< 0.001');
    expect(formatMillionTonnes(0)).toBe('0');
  });
});
