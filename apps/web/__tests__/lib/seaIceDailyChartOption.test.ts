import { buildSeaIceDailyOption } from '@/lib/seaIceDailyChartOption';

import { findColorStrings } from '../fixtures/colorStrings';
import { SEA_ICE } from '../fixtures/glacierMelting';

interface Series {
  name: string;
  data: (number | null)[];
  muted?: boolean;
  silent?: boolean;
  connectNulls: boolean;
  lineStyle: { type?: string };
}

interface Option {
  aria: { label: { description: string } };
  legend: { data: string[] };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  yAxis: { min?: number; scale?: boolean };
  series: Series[];
}

const build = (hemisphere: 'arctic' | 'antarctic') =>
  buildSeaIceDailyOption(SEA_ICE, hemisphere) as unknown as Option;

describe('buildSeaIceDailyOption', () => {
  it('should highlight 2026 and 2012 in the Arctic, then the dashed 1981–2010 average', () => {
    const option = build('arctic');

    expect(option.legend.data).toEqual([
      '2026 (latest year)',
      '2012 (record low)',
      '1981–2010 average',
    ]);
    const highlighted = option.series.filter((series) => !series.muted);
    expect(highlighted.map(({ name }) => name)).toEqual(option.legend.data);
    expect(highlighted[2].lineStyle.type).toBe('dashed');
  });

  it('should highlight 2026 and 2023 in the Antarctic', () => {
    expect(build('antarctic').legend.data.slice(0, 2)).toEqual([
      '2026 (latest year)',
      '2023 (record low)',
    ]);
  });

  it('should bridge missing days on the muted lines only', () => {
    const { series } = build('arctic');
    const muted = series.filter((item) => item.muted);
    const others = series.filter((item) => !item.muted);

    expect(muted.length).toBeGreaterThan(40);
    expect(muted.every((item) => item.connectNulls && item.silent)).toBe(true);
    expect(others.every((item) => item.connectNulls === false)).toBe(true);
  });

  it('should start the value axis at zero', () => {
    const { yAxis } = build('arctic');

    expect(yAxis.min).toBe(0);
    expect(yAxis.scale).toBeUndefined();
  });

  it('should list the highlighted years and the average in the tooltip, with a no-data text', () => {
    const text = build('arctic').tooltip.formatter([{ dataIndex: 259 }]);

    expect(text).toContain('16 Sep');
    expect(text).toContain('2012 (record low): ');
    expect(text).toContain('1981–2010 average: ');
    expect(text).toContain('million km²');
    // 29 February never has a value in a common year.
    expect(build('arctic').tooltip.formatter([{ dataIndex: 59 }])).toContain(
      '2026 (latest year): No data',
    );
  });

  it('should set its own aria description naming the hemisphere', () => {
    expect(build('antarctic').aria.label.description).toContain('Daily Antarctic sea ice extent');
  });

  it('should carry no color', () => {
    expect(findColorStrings(build('arctic'))).toEqual([]);
  });
});
