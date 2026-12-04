import { buildPlasticOutlookOption } from '@/lib/plasticOutlookChartOption';

import { OUTLOOK } from '../fixtures/plasticPollution';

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

describe('plasticOutlookChartOption', () => {
  it('should draw three named lines from zero with end labels', () => {
    const option = buildPlasticOutlookOption(OUTLOOK, 'oceanStock');
    const series = seriesOf(option);

    expect(series.map(({ name }) => name)).toEqual([
      'Baseline',
      'Regional Action',
      'Global Ambition',
    ]);
    expect(series.every(({ endLabel }) => endLabel !== undefined)).toBe(true);
    expect(series.every(({ data }) => data.length === 42)).toBe(true);
    expect(axisOf(option, 'yAxis').min).toBe(0);
  });

  it('should hide the outlook end names and free the right margin on a narrow chart', () => {
    const option = buildPlasticOutlookOption(OUTLOOK, 'waste') as {
      grid: { right: number };
      media: {
        query?: { maxWidth: number };
        option: { grid?: { right?: number }; series?: unknown[] };
      }[];
    };
    const [wide] = option.media;
    const narrow = option.media.at(-1)!;

    expect(option.grid.right).toBe(100);
    expect(wide.query).toBeUndefined();
    expect(wide.option.grid?.right).toBe(100);
    expect(wide.option.series).toHaveLength(3);
    expect(narrow.query).toEqual({ maxWidth: 520 });
    expect(narrow.option.grid?.right).toBe(16);
    expect(JSON.stringify(narrow.option.series)).not.toContain('true');
  });

  it('should leave room for the unit name above the lines', () => {
    const option = buildPlasticOutlookOption(OUTLOOK, 'waste') as {
      grid: { top: number };
      yAxis: { name: string; nameTextStyle: { align: string } };
    };

    expect(option.grid.top).toBeGreaterThanOrEqual(30);
    expect(option.yAxis.name).toBe('Mt');
    expect(option.yAxis.nameTextStyle.align).toBe('left');
  });

  it('should label the first and last year of the time axis', () => {
    const axis = axisOf(buildPlasticOutlookOption(OUTLOOK, 'waste'), 'xAxis') as unknown as {
      data: string[];
      axisLabel: { interval: (index: number, year: string) => boolean };
    };

    expect(axis.data.filter((year, index) => axis.axisLabel.interval(index, year))).toEqual([
      '2019',
      '2030',
      '2040',
      '2050',
      '2060',
    ]);
  });

  it('should never name a color', () => {
    expect(JSON.stringify(buildPlasticOutlookOption(OUTLOOK, 'waste'))).not.toMatch(
      /"(color|backgroundColor|areaColor)"/,
    );
  });
});
