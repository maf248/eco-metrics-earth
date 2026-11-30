import { CHART_RAMP_TOKENS } from '@/components/charts/chartTokens';
import {
  AIR_CLASS_LABELS,
  airClassPieces,
  findPlace,
  formatAirValue,
  guidelineMultiple,
  lifeLostText,
  pm25Series,
  rankPlaces,
  valueIn,
  yearsLostSeries,
  type AirMeasure,
} from '@/lib/airPollution';
import { buildAirPollutionMapOption, formatAirMapTooltip } from '@/lib/airPollutionMapOption';
import { buildAirPollutionTrendOption } from '@/lib/airPollutionTrendOption';

import { LIFE_EXPECTANCY_FIXTURE, PM25_FIXTURE } from '../fixtures/airQuality';

const pm25 = pm25Series(PM25_FIXTURE);
const yearsLost = yearsLostSeries(LIFE_EXPECTANCY_FIXTURE);

const classOf = (measure: AirMeasure, value: number): number[] =>
  airClassPieces(measure).flatMap(({ gt, gte, lt, lte }, index) =>
    (gt === undefined || value > gt) &&
    (gte === undefined || value >= gte) &&
    (lt === undefined || value < lt) &&
    (lte === undefined || value <= lte)
      ? [index]
      : [],
  );

describe('air pollution values', () => {
  it.each([
    [4.6, 'meets the WHO guideline'],
    [5, 'meets the WHO guideline'],
    [5.1, 'just above the WHO guideline'],
    [14.5, '2.9 times the WHO guideline'],
  ])('should read %s µg/m³ as "%s"', (value, expected) => {
    expect(guidelineMultiple(value)).toBe(expected);
  });

  it.each([
    [0.04, 'less than 1 month'],
    [0.08, '1 month'],
    [0.71, '9 months'],
    [0.97, '1 year'],
    [1.04, '1 year'],
    [1.87, '1.9 years'],
  ])('should read %s years lost as "%s"', (value, expected) => {
    expect(lifeLostText(value)).toBe(expected);
  });

  it('should format a value with its unit', () => {
    expect(formatAirValue(5, 'pm25')).toBe('5.0 µg/m³');
    expect(formatAirValue(0, 'yearsLost')).toBe('None');
    expect(formatAirValue(3.53, 'yearsLost')).toBe('3.5 years');
  });

  it('should read the value of a year and null for a gap, another year or no place', () => {
    const argentina = findPlace(pm25, 'ARG');

    expect(valueIn(pm25, argentina, 2024)).toBe(14.5);
    expect(valueIn(pm25, argentina, 2023)).toBeNull();
    expect(valueIn(pm25, argentina, 1990)).toBeNull();
    expect(valueIn(pm25, findPlace(pm25, 'XXX'), 2024)).toBeNull();
  });
});

describe('airClassPieces', () => {
  it.each<[AirMeasure, number[], number[]]>([
    ['pm25', [1, 5, 5.1, 10, 10.1, 15, 25, 35, 35.1], [0, 0, 1, 1, 2, 2, 3, 4, 5]],
    ['yearsLost', [0, 0.01, 0.49, 0.5, 1, 2, 2.99, 3, 6], [0, 1, 1, 2, 3, 4, 4, 5, 5]],
  ])('should put every %s value in exactly one class', (measure, values, classes) => {
    expect(values.map((value) => classOf(measure, value))).toEqual(classes.map((index) => [index]));
  });

  it('should have one label and one color per class', () => {
    for (const measure of ['pm25', 'yearsLost'] as const) {
      expect(airClassPieces(measure)).toHaveLength(CHART_RAMP_TOKENS.guideline.length);
      expect(AIR_CLASS_LABELS[measure]).toHaveLength(CHART_RAMP_TOKENS.guideline.length);
    }
  });
});

describe('rankPlaces', () => {
  it('should rank places with a value, without the World', () => {
    expect(
      rankPlaces(pm25, 2023, 'descending').map(({ rank, place }) => [rank, place.code]),
    ).toEqual([
      [1, 'IND'],
      [2, 'HKG'],
      [3, 'HUN'],
      [4, 'ISL'],
      [4, 'NRU'],
    ]);
  });

  it('should keep the ranks and the name order of ties when reversed', () => {
    expect(
      rankPlaces(pm25, 2023, 'ascending').map(({ rank, place }) => [rank, place.code]),
    ).toEqual([
      [4, 'ISL'],
      [4, 'NRU'],
      [3, 'HUN'],
      [2, 'HKG'],
      [1, 'IND'],
    ]);
  });
});

describe('buildAirPollutionMapOption', () => {
  const regions = [
    { key: 'ARG', code: 'ARG', name: 'Argentina' },
    { key: 'HKG', code: 'HKG', name: 'Hong Kong' },
    { key: 'no-code', code: null, name: 'Nowhere' },
  ] as Parameters<typeof buildAirPollutionMapOption>[0]['regions'];

  const build = (series = pm25, year = 2024) =>
    buildAirPollutionMapOption({ regions, series, year, selectedCode: 'ARG' }) as {
      aria: { label: { description: string } };
      tooltip: { formatter: (params: { data?: unknown }) => string };
      series: { data: { name: string; value: number; selected?: boolean; silent?: boolean }[] }[];
    };

  it('should give every region an item and mark the selected one', () => {
    const [argentina, hongKong, nowhere] = build().series[0].data;

    expect(argentina).toMatchObject({ name: 'ARG', value: 14.5, selected: true });
    expect(hongKong).toMatchObject({ value: 18, selected: false });
    expect(nowhere).toMatchObject({ value: Number.NaN, silent: true });
  });

  it('should make a place without a value inert', () => {
    expect(build(yearsLost, 2023).series[0].data[1]).toMatchObject({ silent: true });
  });

  it('should describe the map and print a tooltip only for a place with a value', () => {
    const option = build();

    expect(option.aria.label.description).toContain('2024');
    expect(option.tooltip.formatter({ data: option.series[0].data[0] })).toContain('Argentina');
    expect(option.tooltip.formatter({ data: option.series[0].data[2] })).toBe('');
    expect(option.tooltip.formatter({})).toBe('');
  });

  it('should lead the tooltip with what the value means, escaped', () => {
    expect(formatAirMapTooltip({ label: 'A & B', value: 14.5 }, 'pm25', 2024)).toBe(
      '<strong>A &amp; B</strong> · 2024<br/>2.9 times the WHO guideline<br/>14.5 µg/m³',
    );
    expect(formatAirMapTooltip({ label: 'C', value: 0 }, 'yearsLost', 2023)).toContain(
      'No life lost',
    );
    expect(formatAirMapTooltip({ label: 'C', value: 0.04 }, 'yearsLost', 2023)).toContain(
      'Less than 1 month of life lost',
    );
  });
});

describe('buildAirPollutionTrendOption', () => {
  const build = (code: string, series = pm25) => {
    const place = findPlace(series, code);
    if (!place) throw new Error('missing fixture');
    return buildAirPollutionTrendOption(place, findPlace(series, 'OWID_WRL'), series) as {
      legend: { show: boolean };
      tooltip: { valueFormatter: (value: unknown) => string };
      yAxis: { min: number; axisLabel: { formatter: (value: number) => string } };
      series: { name: string; markLine?: { data: { yAxis: number }[] } }[];
    };
  };

  it('should draw the place and the World with a legend', () => {
    const option = build('ARG');

    expect(option.series.map(({ name }) => name)).toEqual(['Argentina', 'World']);
    expect(option.legend.show).toBe(true);
    expect(option.yAxis.min).toBe(0);
  });

  it('should draw only one line for the World', () => {
    const option = build('OWID_WRL');

    expect(option.series).toHaveLength(1);
    expect(option.legend.show).toBe(false);
  });

  it('should draw the guideline for PM2.5 only', () => {
    expect(build('ARG').series[0].markLine?.data).toEqual([{ yAxis: 5 }]);
    expect(build('ARG', yearsLost).series[0].markLine).toBeUndefined();
  });

  it('should format values and gaps', () => {
    const option = build('ARG');

    expect(option.tooltip.valueFormatter(14.5)).toBe('14.5 µg/m³');
    expect(option.tooltip.valueFormatter(null)).toBe('No data');
    expect(option.yAxis.axisLabel.formatter(0.5)).toBe('0.5');
  });
});
