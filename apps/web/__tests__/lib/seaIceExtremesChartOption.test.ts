import { buildSeaIceExtremesOption } from '@/lib/seaIceExtremesChartOption';

import { findColorStrings } from '../fixtures/colorStrings';
import { SEA_ICE } from '../fixtures/glacierMelting';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  xAxis: { data: string[] };
  series: { name: string; data: (number | null)[] }[];
}

const build = (hemisphere: 'arctic' | 'antarctic') =>
  buildSeaIceExtremesOption(SEA_ICE, hemisphere) as unknown as Option;

describe('buildSeaIceExtremesChartOption', () => {
  it('should draw the maximum and the minimum of the complete years 1979–2025, without 2026', () => {
    const option = build('arctic');

    expect(option.series.map(({ name }) => name)).toEqual(['Annual maximum', 'Annual minimum']);
    expect(option.series[0].data).toHaveLength(2025 - 1979 + 1);
    expect(option.xAxis.data[0]).toBe('1979');
    expect(option.xAxis.data[option.xAxis.data.length - 1]).toBe('2025');
    expect(option.xAxis.data).not.toContain('2026');
  });

  it('should print each extreme with its unit in the tooltip', () => {
    const text = build('arctic').tooltip.formatter([{ dataIndex: 0 }]);

    expect(text).toContain('1979');
    expect(text).toMatch(/Annual maximum: \d+\.\d{3} million km²/);
    expect(text).toMatch(/Annual minimum: \d+\.\d{3} million km²/);
  });

  it('should print "No data" for a year that is not complete', () => {
    const arctic = SEA_ICE.hemispheres[0];
    const gap = {
      ...SEA_ICE,
      hemispheres: [
        { ...arctic, annual: { ...arctic.annual, maximum: arctic.annual.maximum.map(() => null) } },
        SEA_ICE.hemispheres[1],
      ],
    };
    const option = buildSeaIceExtremesOption(gap, 'arctic') as unknown as Option;

    expect(option.tooltip.formatter([{ dataIndex: 3 }])).toContain('Annual maximum: No data');
  });

  it('should name the hemisphere in the aria description and carry no color', () => {
    expect(build('antarctic').aria.label.description).toContain('Antarctic');
    expect(findColorStrings(build('arctic'))).toEqual([]);
  });
});
