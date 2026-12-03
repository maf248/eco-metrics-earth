import { buildRegionRows } from '@/lib/glacierRegions';
import {
  buildGlacierRegionsOption,
  glacierRegionsBarsHeight,
} from '@/lib/glacierRegionsChartOption';

import { REGIONS } from '../fixtures/glacierMelting';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  xAxis: { min: number };
  yAxis: { inverse: boolean; data: string[] };
  series: { type: string; data: number[] }[];
}

const rows = buildRegionRows(REGIONS);
const period = { startYear: 2000, endYear: 2023 };
const build = (measure: 'mwe' | 'gt') =>
  buildGlacierRegionsOption(rows, measure, period) as unknown as Option;

describe('buildGlacierRegionsOption', () => {
  it('should draw the ice lost as positive lengths from zero, the largest loss first', () => {
    const option = build('mwe');
    const [series] = option.series;

    expect(series.type).toBe('bar');
    expect(option.xAxis.min).toBe(0);
    expect(option.yAxis.inverse).toBe(true);
    expect(option.yAxis.data[0]).toBe('Central Europe');
    expect(series.data[0]).toBeCloseTo(25.5, 1);
    expect(series.data.every((value) => value > 0)).toBe(true);
    expect([...series.data].sort((a, b) => b - a)).toEqual(series.data);
  });

  it('should order by mass when the measure is mass', () => {
    const option = build('gt');

    expect(option.yAxis.data.slice(0, 3)).toEqual([
      'Alaska',
      'Greenland periphery',
      'Arctic Canada North',
    ]);
    expect(option.aria.label.description).toContain('mass in Gt');
  });

  it('should sign both totals in the tooltip with the real minus sign', () => {
    const text = build('gt').tooltip.formatter([{ dataIndex: 0 }]);

    expect(text).toContain('Alaska');
    expect(text).toContain('Mass: −1,474 Gt');
    expect(text).toMatch(/Thickness: −\d+\.\d m w\.e\./);
  });

  it('should size the chart box by the number of regions', () => {
    expect(glacierRegionsBarsHeight(19)).toBeGreaterThan(glacierRegionsBarsHeight(10));
  });
});
