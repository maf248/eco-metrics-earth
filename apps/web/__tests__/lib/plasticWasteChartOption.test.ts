import { findWasteRegion } from '@/lib/plasticWaste';
import { buildPlasticWasteOption } from '@/lib/plasticWasteChartOption';

import { WASTE } from '../fixtures/plasticPollution';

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

describe('plasticWasteChartOption', () => {
  it('should stack four fates to 100 and label only the last bar', () => {
    const world = findWasteRegion(WASTE)!;
    const option = buildPlasticWasteOption(world, WASTE);
    const series = seriesOf(option);

    expect(series.map(({ name }) => name)).toEqual([
      'Recycled',
      'Incinerated',
      'Landfilled',
      'Mismanaged or littered',
    ]);
    expect(series[0].data).toHaveLength(20);
    expect(axisOf(option, 'yAxis')).toMatchObject({ min: 0, max: 100 });
    const labelled = series.map(({ data }) => data.filter((item) => typeof item === 'object'));
    expect(labelled.every((items) => items.length === 1)).toBe(true);
    expect((series[0].data.at(-1) as { label: { formatter: string } }).label.formatter).toBe('9%');
  });

  it('should print each fate in Mt and percent in the tooltip', () => {
    const option = buildPlasticWasteOption(findWasteRegion(WASTE)!, WASTE) as {
      tooltip: { formatter: (params: unknown[]) => string };
    };

    const text = option.tooltip.formatter([{ axisValueLabel: '2019', dataIndex: 19 }]);

    expect(text).toContain('Recycled: <strong>32.8\u00a0Mt (9.3%)</strong>');
    expect(text).toContain('Total: <strong>353.3\u00a0Mt</strong>');
  });

  it('should label the first and last year of the time axis, every fifth year between', () => {
    const axis = axisOf(
      buildPlasticWasteOption(findWasteRegion(WASTE)!, WASTE),
      'xAxis',
    ) as unknown as {
      data: string[];
      axisLabel: { interval: (index: number, year: string) => boolean };
    };

    expect(axis.data.filter((year, index) => axis.axisLabel.interval(index, year))).toEqual([
      '2000',
      '2005',
      '2010',
      '2015',
      '2019',
    ]);
  });

  it('should never name a color', () => {
    expect(JSON.stringify(buildPlasticWasteOption(findWasteRegion(WASTE)!, WASTE))).not.toMatch(
      /"(color|backgroundColor|areaColor)"/,
    );
  });
});
