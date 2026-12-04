import {
  buildApplicationRows,
  buildApplicationsOption,
} from '@/lib/plasticApplicationsChartOption';

import { PLASTICS_USE } from '../fixtures/plasticPollution';

const axisOf = (option: unknown, axis: 'xAxis' | 'yAxis') =>
  (option as Record<string, Record<string, unknown>>)[axis];

describe('plasticApplicationsChartOption', () => {
  it('should sort the applications largest first with packaging at 142.6', () => {
    const rows = buildApplicationRows(PLASTICS_USE);
    const option = buildApplicationsOption(rows, { endYear: 2019, unit: 'Mt' });

    expect(rows[0]).toMatchObject({ id: 'packaging' });
    expect(rows[0].value).toBeCloseTo(142.599, 3);
    expect(rows.every((row, index) => index === 0 || rows[index - 1].value >= row.value)).toBe(
      true,
    );
    expect(axisOf(option, 'xAxis').min).toBe(0);
  });

  it('should print short application names on the axis and the full ones in the tooltip', () => {
    const rows = buildApplicationRows(PLASTICS_USE);
    const option = buildApplicationsOption(rows, { endYear: 2019, unit: 'Mt' }) as {
      yAxis: { data: string[] };
      tooltip: { formatter: (params: unknown[]) => string };
    };
    const longest = Math.max(...option.yAxis.data.map((label) => label.length));

    expect(option.yAxis.data).toContain('Building & construction');
    expect(option.yAxis.data).toContain('Transport (excl. tyres)');
    expect(option.yAxis.data).not.toContain('Building and construction');
    expect(longest).toBeLessThanOrEqual(24);
    expect(option.tooltip.formatter([{ dataIndex: 1 }])).toContain(rows[1].name);
  });

  it('should never name a color', () => {
    const option = buildApplicationsOption(buildApplicationRows(PLASTICS_USE), {
      endYear: 2019,
      unit: 'Mt',
    });

    expect(JSON.stringify(option)).not.toMatch(/"(color|backgroundColor|areaColor)"/);
  });
});
