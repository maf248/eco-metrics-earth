import {
  ASTERISK_GROUP_IDS,
  assessedOf,
  buildGroupRows,
  buildKeyFigures,
  buildLegendRows,
  formatCategoryShare,
  formatPercentThreatened,
  groupLabel,
  percentThreatened,
  sortGroupRows,
  threatenedOf,
} from '@/lib/redListFigures';
import type { IucnCategoryCounts } from '@eco-metrics/shared';

import { RED_LIST_FIXTURE } from '../fixtures/endangeredSpecies';

const group = (id: string): IucnCategoryCounts => {
  const found = RED_LIST_FIXTURE.groups.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No group ${id}`);
  return found.counts;
};

describe('red list figures', () => {
  it('should sum the eight counts as the species assessed', () => {
    expect(assessedOf(RED_LIST_FIXTURE.counts)).toBe(175_794);
  });

  it('should count CR, EN and VU as threatened', () => {
    expect(threatenedOf(RED_LIST_FIXTURE.counts)).toBe(49_505);
  });

  it('should compute the best estimate without extinct and data deficient species', () => {
    // (10,947 + 20,372 + 18,186) / (175,794 - 951 - 23,037) = 49,505 / 151,806
    const percent = percentThreatened(RED_LIST_FIXTURE.counts);

    expect(percent).toBeCloseTo((49_505 / 151_806) * 100, 6);
    expect(formatPercentThreatened(percent)).toBe('32.6%');
  });

  it('should compute the share of mammals, plants, amphibians and fungi from the fixture', () => {
    expect(formatPercentThreatened(percentThreatened(group('mammals')))).toBe('26.5%');
    expect(formatPercentThreatened(percentThreatened(group('plants')))).toBe('42.2%');
    expect(formatPercentThreatened(percentThreatened(group('amphibians')))).toBe('41.0%');
    expect(formatPercentThreatened(percentThreatened(group('fungi')))).toBe('38.9%');
  });

  it('should give null for a zero denominator and show an em dash, never 0%', () => {
    const onlyExtinctAndUnknown: IucnCategoryCounts = {
      LC: 0,
      NT: 0,
      VU: 0,
      EN: 0,
      CR: 0,
      EW: 0,
      EX: 5,
      DD: 4,
    };

    expect(percentThreatened(onlyExtinctAndUnknown)).toBeNull();
    expect(formatPercentThreatened(null)).toBe('—');
  });

  it('should write the four key figures in full numbers without abbreviation', () => {
    const figures = buildKeyFigures(RED_LIST_FIXTURE);

    expect(figures.map(({ id, value }) => [id, value])).toEqual([
      ['assessed', '175,794'],
      ['threatened', '49,505'],
      ['extinct', '951'],
      ['extinct-in-the-wild', '83'],
    ]);
    expect(figures[0].detail).toBe('28.2% of them are threatened');
    for (const { value } of figures) {
      expect(value).not.toMatch(/[kKM]/);
    }
  });

  it('should list the eight categories in order with names, counts and shares', () => {
    const rows = buildLegendRows(RED_LIST_FIXTURE);

    expect(rows.map(({ code }) => code)).toEqual(['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD']);
    expect(rows.map(({ token }) => token)).toEqual([
      'iucn-lc',
      'iucn-nt',
      'iucn-vu',
      'iucn-en',
      'iucn-cr',
      'iucn-ew',
      'iucn-ex',
      'iucn-dd',
    ]);
    expect(rows[0]).toMatchObject({ name: 'Least Concern', count: 91_517, share: '52.1%' });
    expect(rows[5]).toMatchObject({ name: 'Extinct in the Wild', count: 83, share: '< 0.1%' });
    expect(rows[6]).toMatchObject({ name: 'Extinct', count: 951, share: '0.5%' });
  });

  it('should format shares: below 0.1 for a non-zero count, zero for none, em dash without a total', () => {
    expect(formatCategoryShare(83, 175_794)).toBe('< 0.1%');
    expect(formatCategoryShare(0, 1_000)).toBe('0.0%');
    expect(formatCategoryShare(5, 0)).toBe('—');
  });

  it('should mark exactly the groups under 80% assessed with an asterisk', () => {
    const rows = buildGroupRows(RED_LIST_FIXTURE);

    expect(rows.filter(({ asterisk }) => asterisk).map(({ id }) => id)).toEqual([
      'fishes',
      'insects',
      'plants',
      'fungi',
    ]);
    expect([...ASTERISK_GROUP_IDS].sort()).toEqual(['fishes', 'fungi', 'insects', 'plants']);
    expect(groupLabel(rows[6])).toBe('Plants*');
    expect(groupLabel(rows[0])).toBe('Mammals');
  });

  it('should sort by the share threatened, highest first', () => {
    const sorted = sortGroupRows(buildGroupRows(RED_LIST_FIXTURE), 'percent');

    expect(sorted.slice(0, 3).map(({ id }) => id)).toEqual(['plants', 'amphibians', 'fungi']);
  });

  it('should sort by extinct species, highest first, keeping fungi at zero', () => {
    const sorted = sortGroupRows(buildGroupRows(RED_LIST_FIXTURE), 'extinct');

    expect(sorted.slice(0, 2).map(({ id, extinct }) => [id, extinct])).toEqual([
      ['birds', 164],
      ['plants', 145],
    ]);
    expect(sorted.at(-1)).toMatchObject({ id: 'fungi', extinct: 0 });
  });

  it('should sort a group without a share last', () => {
    const rows = buildGroupRows(RED_LIST_FIXTURE).map((row) =>
      row.id === 'birds' ? { ...row, percent: null } : row,
    );

    expect(sortGroupRows(rows, 'percent').at(-1)?.id).toBe('birds');
  });
});
