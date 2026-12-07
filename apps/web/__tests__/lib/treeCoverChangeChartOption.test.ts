import {
  buildTreeCoverChangeOption,
  treeCoverChangeBarsHeight,
} from '@/lib/treeCoverChangeChartOption';

import { RESTORATION } from '../fixtures/reforestation';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  xAxis: { axisLabel: { formatter: (value: number) => string } };
  yAxis: { inverse: boolean; data: string[] };
  series: {
    type: string;
    name: string;
    stack: string;
    data: (number | null)[];
    label: {
      show: boolean;
      position: string;
      formatter: (params: { dataIndex: number }) => string;
    };
  }[];
}

const { countries } = RESTORATION.treeCoverChange;
const range = { startYear: 2000, endYear: 2020 };
const build = () => buildTreeCoverChangeOption(countries, range) as unknown as Option;

describe('buildTreeCoverChangeOption', () => {
  it('should list the largest gains first and the largest losses last, leaving out no change', () => {
    expect(build().yAxis.data).toEqual(['China', 'India', 'Malta', 'Luxembourg', 'Brazil']);
  });

  it('should draw gains and losses as two stacked bar series, gain first', () => {
    const { series } = build();

    expect(series.map(({ name, type, stack }) => [name, type, stack])).toEqual([
      ['Net gain', 'bar', 'net'],
      ['Net loss', 'bar', 'net'],
    ]);
  });

  it('should put a gain right of zero and a loss left of it, in million hectares', () => {
    const { series } = build();

    expect(series[0].data).toEqual([30, 3, 0.004, null, null]);
    expect(series[1].data).toEqual([null, null, null, -0.001, -50]);
  });

  it('should print signed values in the tooltip with the real minus sign', () => {
    const option = build();
    const gain = option.tooltip.formatter([{ dataIndex: 0 }]);
    const loss = option.tooltip.formatter([{ dataIndex: 4 }]);

    expect(gain).toContain('Net change: <strong>+30.00');
    expect(gain).toContain('Gain +50.00\u00a0Mha');
    expect(loss).toContain('Net change: <strong>−50.00');
    expect(loss).toContain('loss −60.00\u00a0Mha');
  });

  it('should print the net, gain and loss in one unit, million hectares', () => {
    const tooltip = build().tooltip.formatter([{ dataIndex: 0 }]);

    expect(tooltip).not.toContain('thousand');
    expect(tooltip.match(/Mha/g)).toHaveLength(3);
  });

  it('should label every bar with its signed net value at the outer end', () => {
    const { series } = build();

    expect(series.map(({ label }) => [label.show, label.position])).toEqual([
      [true, 'right'],
      [true, 'left'],
    ]);
    const labels = [0, 1, 2, 3, 4].map((index) =>
      series[index < 3 ? 0 : 1].label.formatter({ dataIndex: index }),
    );
    expect(labels).toEqual(['+30.00', '+3.00', '0.00', '0.00', '−50.00']);
  });

  it('should keep room at both ends of the axis for the labels', () => {
    const { xAxis } = build() as unknown as { xAxis: { boundaryGap: string[] } };

    expect(xAxis.boundaryGap).toEqual(['18%', '18%']);
  });

  it('should sign the axis labels', () => {
    const { formatter } = build().xAxis.axisLabel;

    expect(formatter(-10)).toBe('−10');
    expect(formatter(10)).toBe('+10');
    expect(formatter(0)).toBe('0');
  });

  it('should escape a country name in the tooltip', () => {
    const odd = [{ ...countries[1], name: '<b>X</b>' }];
    const option = buildTreeCoverChangeOption(odd, range) as unknown as Option;

    expect(option.tooltip.formatter([{ dataIndex: 0 }])).toContain('&lt;b&gt;X&lt;/b&gt;');
  });

  it('should size the box from the number of bars', () => {
    expect(treeCoverChangeBarsHeight(30)).toBeGreaterThan(treeCoverChangeBarsHeight(10));
  });

  it('should write its own description and name no color', () => {
    const option = build();

    expect(option.aria.label.description).toContain('2000 to 2020');
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
    // The bar labels inherit their bar's token color from the theme; nothing else names a color.
    const json = JSON.stringify(option).replaceAll('"color":"inherit"', '');
    expect(json).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });

  it('should label each bar in its own color, without an outline', () => {
    const option = build();

    for (const series of option.series) {
      expect(series.label).toMatchObject({ show: true, color: 'inherit', textBorderWidth: 0 });
    }
  });
});
