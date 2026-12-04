import { buildPlasticUseOption } from '@/lib/plasticUseChartOption';

import { PLASTICS_USE } from '../fixtures/plasticPollution';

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

describe('plasticUseChartOption', () => {
  it('should draw the use line from zero with an aria description of its own', () => {
    const option = buildPlasticUseOption(PLASTICS_USE);

    expect(axisOf(option, 'yAxis').min).toBe(0);
    expect(seriesOf(option)[0].data).toHaveLength(30);
    expect(seriesOf(option)[0].data.at(-1)).toBeCloseTo(459.746, 3);
    expect(JSON.stringify(option)).toContain('World plastics use per year');
  });

  it('should leave room for the unit name above the line chart', () => {
    const option = buildPlasticUseOption(PLASTICS_USE) as {
      grid: { top: number };
      yAxis: { name: string; nameTextStyle: { align: string } };
    };

    expect(option.grid.top).toBeGreaterThanOrEqual(30);
    expect(option.yAxis.name).toBe('Mt');
    expect(option.yAxis.nameTextStyle.align).toBe('left');
  });

  it('should label the first and last year of the time axis', () => {
    const axis = axisOf(buildPlasticUseOption(PLASTICS_USE), 'xAxis') as unknown as {
      data: string[];
      axisLabel: { interval: (index: number, year: string) => boolean };
    };

    expect(axis.data.filter((year, index) => axis.axisLabel.interval(index, year))).toEqual([
      '1990',
      '2000',
      '2010',
      '2019',
    ]);
  });

  it('should never name a color', () => {
    expect(JSON.stringify(buildPlasticUseOption(PLASTICS_USE))).not.toMatch(
      /"(color|backgroundColor|areaColor)"/,
    );
  });
});
