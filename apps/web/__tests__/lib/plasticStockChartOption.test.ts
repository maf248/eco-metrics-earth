import { buildPlasticStockOption } from '@/lib/plasticStockChartOption';
import { findLeakageRegion } from '@/lib/plasticWaste';

import { LEAKAGE } from '../fixtures/plasticPollution';

type Series = {
  type: string;
  name: string;
  data: unknown[];
  areaStyle?: unknown;
  endLabel?: unknown;
}[];
const seriesOf = (option: unknown): Series => (option as { series: Series }).series;
const axisOf = (option: unknown, axis: 'xAxis' | 'yAxis') =>
  (option as Record<string, Record<string, unknown>>)[axis];

describe('plasticStockChartOption', () => {
  it('should draw two areas of the stock from zero ending at 109.4 and 30.4', () => {
    const option = buildPlasticStockOption(findLeakageRegion(LEAKAGE)!, LEAKAGE);
    const series = seriesOf(option);

    expect(axisOf(option, 'yAxis').min).toBe(0);
    expect(series.map(({ name }) => name)).toEqual(['Rivers and lakes', 'Ocean']);
    expect(series[0].data.at(-1)).toBeCloseTo(109.437, 3);
    expect(series[1].data.at(-1)).toBeCloseTo(30.409, 3);
    expect(series.every(({ areaStyle }) => areaStyle !== undefined)).toBe(true);
  });

  it('should leave room for the unit name above the area chart', () => {
    const option = buildPlasticStockOption(findLeakageRegion(LEAKAGE)!, LEAKAGE) as {
      grid: { top: number };
      yAxis: { name: string; nameTextStyle: { align: string } };
    };

    expect(option.grid.top).toBeGreaterThanOrEqual(30);
    expect(option.yAxis.name).toBe('Mt');
    expect(option.yAxis.nameTextStyle.align).toBe('left');
  });

  it('should label the first and last year of the time axis', () => {
    const axis = axisOf(
      buildPlasticStockOption(findLeakageRegion(LEAKAGE)!, LEAKAGE),
      'xAxis',
    ) as unknown as {
      data: string[];
      axisLabel: { interval: (index: number, year: string) => boolean };
    };

    expect(axis.data.filter((year, index) => axis.axisLabel.interval(index, year))).toEqual([
      '2000',
      '2010',
      '2019',
    ]);
  });

  it('should never name a color', () => {
    expect(
      JSON.stringify(buildPlasticStockOption(findLeakageRegion(LEAKAGE)!, LEAKAGE)),
    ).not.toMatch(/"(color|backgroundColor|areaColor)"/);
  });
});
