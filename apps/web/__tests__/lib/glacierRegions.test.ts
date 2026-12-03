import {
  buildRegionRows,
  defaultRegionSort,
  formatRegionTotal,
  REGION_MEASURE_LABELS,
  sortRegionRows,
} from '@/lib/glacierRegions';

import { REGIONS } from '../fixtures/glacierMelting';

const rows = buildRegionRows(REGIONS);
const ranked = (key: 'mwe' | 'gt') => sortRegionRows(rows, defaultRegionSort(key));
const text = (key: 'mwe' | 'gt', index: number) => {
  const row = ranked(key).at(index);
  return `${row?.name} ${formatRegionTotal(row?.[key] ?? 0, key)}`;
};

describe('glacier regions', () => {
  it('should build one row per region with its two totals', () => {
    expect(rows).toHaveLength(19);
  });

  it('should rank by thickness, Central Europe first and Antarctic and subantarctic last', () => {
    expect(text('mwe', 0)).toBe('Central Europe −25.5');
    expect(text('mwe', -1)).toBe('Antarctic and subantarctic −3.5');
  });

  it('should rank by mass, Alaska first, then the Greenland periphery and Arctic Canada North', () => {
    expect(text('gt', 0)).toBe('Alaska −1,474');
    expect(text('gt', 1)).toBe('Greenland periphery −850');
    expect(text('gt', 2)).toBe('Arctic Canada North −730');
  });

  it('should number the ranks from 1 for the largest loss', () => {
    expect(
      ranked('gt')
        .map(({ rank }) => rank)
        .slice(0, 3),
    ).toEqual([1, 2, 3]);
  });

  it('should reverse the order without changing the ranks', () => {
    const ascending = sortRegionRows(rows, { key: 'mwe', order: 'ascending' });
    const descending = sortRegionRows(rows, { key: 'mwe', order: 'descending' });

    expect(descending[0].id).toBe(ascending[18].id);
    expect(descending[0].rank).toBe(ascending[18].rank);
  });

  it('should print totals with a real minus sign and name both measures', () => {
    expect(formatRegionTotal(-25.46, 'mwe')).toBe('−25.5');
    expect(formatRegionTotal(-1474.2, 'gt')).toBe('−1,474');
    expect(REGION_MEASURE_LABELS.mwe.unit).toBe('m w.e.');
    expect(REGION_MEASURE_LABELS.gt.unit).toBe('Gt');
  });
});
