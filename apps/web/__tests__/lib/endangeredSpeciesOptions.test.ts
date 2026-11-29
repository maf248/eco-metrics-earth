import { readFileSync } from 'node:fs';
import path from 'node:path';

import { DONUT_MIN_ANGLE, buildIucnCategoryDonutOption } from '@/lib/iucnCategoryDonutOption';
import { buildLivingPlanetIndexOption, formatIndexValue } from '@/lib/livingPlanetIndexChartOption';
import { buildGroupRows } from '@/lib/redListFigures';
import {
  buildSpeciesGroupBarOption,
  formatGroupTooltip,
  speciesGroupBarsHeight,
} from '@/lib/speciesGroupBarOption';
import {
  buildThreatenedSpeciesMapOption,
  formatThreatenedTooltip,
} from '@/lib/threatenedSpeciesMapOption';
import type { WorldRegion } from '@/lib/worldGeometry';

import { findColorStrings } from '../fixtures/colorStrings';
import {
  LIVING_PLANET_INDEX_FIXTURE,
  RED_LIST_FIXTURE,
  THREATENED_BY_COUNTRY_FIXTURE,
} from '../fixtures/endangeredSpecies';

interface DataItem {
  name: string;
  value: number | null;
  silent?: boolean;
  emphasis?: { disabled: boolean };
  tooltip?: { show: boolean };
}

interface Series {
  type: string;
  name: string;
  stack?: string;
  data: DataItem[];
  minAngle: number;
  padAngle: number;
  label: { show: boolean };
  lineStyle: { width: number };
  tooltip?: { show: boolean };
  markLine?: { data: { yAxis: number; label: { formatter: string } }[] };
}

/** The parts of the built options the tests read; every builder fills the ones its chart uses. */
interface ChartOption {
  aria: { label: { description: string } };
  legend: { show?: boolean; selected: Record<string, boolean>; data: string[] };
  tooltip: { formatter: (params: unknown) => string };
  xAxis: { min: number; axisLabel: { formatter: (value: number) => string } };
  yAxis: { min: number; inverse: boolean; data: string[] };
  visualMap: { pieces: { lt?: number; gte?: number }[] };
  series: Series[];
}

const asChart = (option: unknown): ChartOption => option as ChartOption;

const SRC = path.resolve(__dirname, '../../src/lib');
const SOURCES = [
  'iucnCategoryDonutOption.ts',
  'speciesGroupBarOption.ts',
  'livingPlanetIndexChartOption.ts',
  'threatenedSpeciesMapOption.ts',
];

describe('IUCN category donut option', () => {
  const option = asChart(buildIucnCategoryDonutOption(RED_LIST_FIXTURE.counts));
  const [series] = option.series;

  it('should have eight items in the order LC, NT, VU, EN, CR, EW, EX, DD with the counts', () => {
    expect(series.data.map(({ name }) => name)).toEqual([
      'Least Concern',
      'Near Threatened',
      'Vulnerable',
      'Endangered',
      'Critically Endangered',
      'Extinct in the Wild',
      'Extinct',
      'Data Deficient',
    ]);
    expect(series.data.map(({ value }) => value)).toEqual([
      91_517, 10_701, 18_186, 20_372, 10_947, 83, 951, 23_037,
    ]);
  });

  it('should keep the smallest slices hoverable, hide labels and the legend', () => {
    expect(series.minAngle).toBe(DONUT_MIN_ANGLE);
    expect(series.padAngle).toBeGreaterThan(0);
    expect(series.label.show).toBe(false);
    expect(option.legend.show).toBe(false);
  });

  it('should set its own aria description and print exact values in the tooltip', () => {
    expect(option.aria.label.description).toContain('175,794 species');
    expect(option.aria.label.description).toContain('Extinct in the Wild 83 (< 0.1%)');
    const text = option.tooltip.formatter({ data: series.data[5] });
    expect(text).toContain('Extinct in the Wild');
    expect(text).toContain('<strong>83</strong>');
  });
});

describe('species group bar option', () => {
  const rows = buildGroupRows(RED_LIST_FIXTURE);

  it('should sort by the share, highest first, with bars from zero and asterisk labels', () => {
    const option = asChart(buildSpeciesGroupBarOption(rows, 'percent'));

    expect(option.yAxis.data.slice(0, 3)).toEqual(['Plants*', 'Amphibians', 'Fungi*']);
    expect(option.yAxis.inverse).toBe(true);
    expect(option.xAxis.min).toBe(0);
    expect(option.series).toHaveLength(1);
    expect(option.series[0].data[0].value).toBe(42.2);
    expect(option.xAxis.axisLabel.formatter(40)).toBe('40%');
  });

  it('should re-sort by extinct species and keep fungi at zero', () => {
    const option = asChart(buildSpeciesGroupBarOption(rows, 'extinct'));

    expect(option.yAxis.data.slice(0, 2)).toEqual(['Birds', 'Plants*']);
    expect(option.series[0].data.at(-1)).toMatchObject({ value: 0 });
    expect(option.xAxis.axisLabel.formatter(1000)).toBe('1,000');
  });

  it('should leave a missing share as a gap', () => {
    const withoutShare = rows.map((row) => (row.id === 'birds' ? { ...row, percent: null } : row));
    const option = asChart(buildSpeciesGroupBarOption(withoutShare, 'percent'));

    expect(option.series[0].data.at(-1)?.value).toBeNull();
  });

  it('should show assessed, threatened and share in the tooltip, with the coverage note on asterisk groups', () => {
    const plants = rows.find(({ id }) => id === 'plants');
    const mammals = rows.find(({ id }) => id === 'mammals');
    if (!plants || !mammals) throw new Error('rows missing');

    const text = formatGroupTooltip(plants, 'percent');
    expect(text).toContain('Plants*');
    expect(text).toContain('Assessed species: 78,323');
    expect(text).toContain('Threatened share: 42.2%');
    expect(text).toContain('Under 80% of described species assessed');
    expect(formatGroupTooltip(mammals, 'extinct')).toContain('Extinct species: 96');
    expect(formatGroupTooltip(mammals, 'extinct')).not.toContain('Under 80%');
  });

  it('should resolve the tooltip of the hovered bar', () => {
    const option = asChart(buildSpeciesGroupBarOption(rows, 'percent'));

    expect(option.tooltip.formatter([{ dataIndex: 0 }])).toContain('Plants*');
    expect(option.tooltip.formatter([])).toBe('');
  });

  it('should size the chart box from the number of groups', () => {
    expect(speciesGroupBarsHeight(8)).toBe(320);
  });
});

describe('Living Planet Index chart option', () => {
  const option = asChart(buildLivingPlanetIndexOption(LIVING_PLANET_INDEX_FIXTURE));
  const lines = option.series.filter((entry) => !entry.stack && !entry.markLine);

  it('should always hold the six regions, the World first, plus the band of the World', () => {
    expect(lines.map(({ name }) => name)).toEqual([
      'World',
      'Africa',
      'Asia and Pacific',
      'Europe and Central Asia',
      'Latin America and the Caribbean',
      'North America',
    ]);
    expect(option.series.filter((entry) => entry.stack)).toHaveLength(2);
    expect(lines[0].lineStyle.width).toBeGreaterThan(lines[1].lineStyle.width);
  });

  it('should select the World only in the legend', () => {
    expect(option.legend.selected).toEqual({
      World: true,
      Africa: false,
      'Asia and Pacific': false,
      'Europe and Central Asia': false,
      'Latin America and the Caribbean': false,
      'North America': false,
    });
    expect(option.legend.data).toHaveLength(6);
  });

  it('should exclude the band from the tooltip', () => {
    for (const band of option.series.filter((entry) => entry.stack)) {
      expect(band.tooltip).toEqual({ show: false });
    }
  });

  it('should keep the reference line out of the legend, so no toggle hides it', () => {
    expect(option.series.find((entry) => entry.markLine)?.name).toBe('1970 level');
    expect(option.legend.data).not.toContain('1970 level');
  });

  it('should draw a labelled reference line at 1 and keep zero on the axis', () => {
    const markLine = option.series.find((entry) => entry.markLine)?.markLine;

    expect(markLine?.data[0].yAxis).toBe(1);
    expect(markLine?.data[0].label.formatter).toBe('1970 level');
    expect(option.yAxis.min).toBe(0);
  });

  it('should print a year, every shown series and the World interval in the tooltip', () => {
    const text = option.tooltip.formatter([
      { dataIndex: 52, seriesName: 'World', marker: '', value: 0.2677 },
      { dataIndex: 52, seriesName: 'Africa', marker: '', value: null },
    ]);

    expect(text).toContain('2022');
    expect(text).toContain('World: <strong>0.27</strong>');
    expect(text).toContain('Africa: <strong>No data</strong>');
    expect(text).toContain('World range 0.22 to 0.33');
    expect(option.tooltip.formatter([])).toBe('');
  });

  it('should not print the World interval when only a region is shown', () => {
    const text = option.tooltip.formatter({
      dataIndex: 52,
      seriesName: 'Africa',
      marker: '',
      value: 0.2,
    });

    expect(text).not.toContain('range');
  });

  it('should format index values with two decimals', () => {
    expect(formatIndexValue(1)).toBe('1.00');
    expect(formatIndexValue(0.2677)).toBe('0.27');
  });

  it('should set its own aria description', () => {
    expect(option.aria.label.description).toContain('1970 to 2022');
  });
});

describe('threatened species map option', () => {
  const regions: WorldRegion[] = [
    { key: 'BRA', code: 'BRA', name: 'Brazil' },
    { key: 'XXX', code: 'XXX', name: 'Elsewhere' },
    { key: 'region:Sea', code: null, name: 'Sea' },
  ];
  const countries = [
    ...THREATENED_BY_COUNTRY_FIXTURE.countries.filter(({ code }) => code === 'BRA'),
    { code: 'XXX', name: 'Elsewhere', mammals: 5, birds: 5, fish: 5, plants: null },
  ];
  const build = (measure: Parameters<typeof buildThreatenedSpeciesMapOption>[0]['measure']) =>
    asChart(
      buildThreatenedSpeciesMapOption({
        regions,
        countries,
        measure,
        year: 2022,
        selectedCode: 'BRA',
      }),
    );

  it('should give a country with a value its count, name and an explicit selection flag', () => {
    const [item] = build('total').series[0].data;

    expect(item).toMatchObject({ name: 'BRA', value: 1_958, label: 'Brazil', selected: true });
  });

  it('should make a total with a missing group, and a region without an entity, inert', () => {
    const [, missingGroup, noEntity] = build('total').series[0].data;

    for (const item of [missingGroup, noEntity]) {
      expect(item).toMatchObject({ silent: true, emphasis: { disabled: true } });
      expect(item.tooltip).toEqual({ show: false });
    }
  });

  it('should keep the other measures of a country with a missing group', () => {
    const [, item] = build('mammals').series[0].data;

    expect(item).toMatchObject({ name: 'XXX', value: 5 });
    expect(build('plants').series[0].data[1].silent).toBe(true);
  });

  it('should classify with the fixed breaks of the measure', () => {
    expect(build('total').visualMap.pieces).toEqual([
      { lt: 50 },
      { gte: 50, lt: 100 },
      { gte: 100, lt: 250 },
      { gte: 250, lt: 600 },
      { gte: 600 },
    ]);
    expect(build('fish').visualMap.pieces[0]).toEqual({ lt: 10 });
  });

  it('should describe the map for assistive technology and print the count in the tooltip', () => {
    const option = build('birds');

    expect(option.aria.label.description).toContain('2022');
    expect(option.aria.label.description).toContain('birds');
    expect(option.tooltip.formatter({ data: { label: 'Brazil', value: 155 } })).toBe(
      formatThreatenedTooltip('birds', { label: 'Brazil', value: 155 }),
    );
    expect(option.tooltip.formatter({ data: {} })).toBe('');
    expect(formatThreatenedTooltip('total', { label: 'Brazil', value: 1958 })).toContain(
      'Total: 1,958 threatened species',
    );
  });

  it('should be a single zoomable map series with single selection', () => {
    const [series] = build('total').series;

    expect(series).toMatchObject({ type: 'map', roam: true, selectedMode: 'single' });
  });
});

describe('option builders name no color', () => {
  it('should not put a color in any built option', () => {
    const options = [
      buildIucnCategoryDonutOption(RED_LIST_FIXTURE.counts),
      buildSpeciesGroupBarOption(buildGroupRows(RED_LIST_FIXTURE), 'percent'),
      buildLivingPlanetIndexOption(LIVING_PLANET_INDEX_FIXTURE),
      buildThreatenedSpeciesMapOption({
        regions: [{ key: 'BRA', code: 'BRA', name: 'Brazil' }],
        countries: THREATENED_BY_COUNTRY_FIXTURE.countries,
        measure: 'total',
        year: 2022,
        selectedCode: null,
      }),
    ];

    for (const option of options) {
      expect(findColorStrings(option)).toEqual([]);
    }
  });

  it.each(SOURCES)('should not write a color literal in %s', (file) => {
    const source = readFileSync(path.join(SRC, file), 'utf8');

    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(/);
  });
});
