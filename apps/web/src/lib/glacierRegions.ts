import { formatMetres, formatSignedGigatonnes } from '@/lib/glacierMeltingKeyFigures';
import type { GlacierRegionsData } from '@eco-metrics/shared';

/** The two measures a region is ranked by. */
export type RegionMeasure = 'mwe' | 'gt';

export type RegionSortOrder = 'ascending' | 'descending';

export interface RegionSort {
  key: RegionMeasure;
  order: RegionSortOrder;
}

/** The sort a measure starts with: the largest loss (the most negative total) first. */
export function defaultRegionSort(key: RegionMeasure): RegionSort {
  return { key, order: 'ascending' };
}

export interface RegionRow {
  id: string;
  number: number;
  name: string;
  /** Total change over the payload's years, metres of water equivalent over the region's area. */
  mwe: number;
  /** Total change over the payload's years, gigatonnes. */
  gt: number;
}

/** Rank of the region by the sort measure, 1 for the largest loss; ties share a rank. */
export interface RankedRegionRow extends RegionRow {
  rank: number;
}

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

/** One row per region with its two totals, in the payload's (region number) order. */
export function buildRegionRows(data: GlacierRegionsData): RegionRow[] {
  return data.regions.map(({ id, number, name, mwe, gt }) => ({
    id,
    number,
    name,
    mwe: sum(mwe),
    gt: sum(gt),
  }));
}

/**
 * The rows ranked and ordered by a measure. The rank is a competition rank by the loss (the most
 * negative total is 1) and does not change with the order, which only reverses the list.
 */
export function sortRegionRows(rows: readonly RegionRow[], sort: RegionSort): RankedRegionRow[] {
  const { key, order } = sort;
  const byLoss = [...rows].sort((a, b) => a[key] - b[key] || a.number - b.number);
  const ranked = byLoss.map((row) => ({
    ...row,
    rank: byLoss.findIndex((other) => other[key] === row[key]) + 1,
  }));
  return order === 'ascending' ? ranked : ranked.reverse();
}

/** A total as the table and tooltip print it: `−25.5` m w.e. or `−1,474` Gt. */
export function formatRegionTotal(value: number, measure: RegionMeasure): string {
  return measure === 'mwe' ? formatMetres(value) : formatSignedGigatonnes(value);
}

export const REGION_MEASURE_LABELS: Record<RegionMeasure, { name: string; unit: string }> = {
  mwe: { name: 'Thickness', unit: 'm w.e.' },
  gt: { name: 'Mass', unit: 'Gt' },
};
