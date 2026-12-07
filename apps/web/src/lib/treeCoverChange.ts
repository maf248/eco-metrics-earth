import {
  formatOneDecimal,
  formatThousandHectaresValue,
  formatWhole,
  MINUS_SIGN,
} from '@/lib/formatNumber';
import type { TreeCoverChangeCountry, TreeCoverChangeData } from '@eco-metrics/shared';

/** The smallest tree cover in 2000, in hectares, of a country that can be a net gain country. */
export const MIN_BASELINE_HECTARES = 100_000;

/** How many of the largest gains and of the largest losses the chart draws. */
export const TREE_COVER_CHART_SIZE = 15;

export type TreeCoverSortKey = 'name' | 'extent2000' | 'gain' | 'loss' | 'net';

export interface TreeCoverSort {
  key: TreeCoverSortKey;
  order: 'ascending' | 'descending';
}

/** The net change, largest gain first. */
export const DEFAULT_TREE_COVER_SORT: TreeCoverSort = { key: 'net', order: 'descending' };

export type TreeCoverFilter = 'all' | 'netGain';

export const TREE_COVER_FILTER_OPTIONS: { value: TreeCoverFilter; label: string }[] = [
  { value: 'all', label: 'All countries' },
  { value: 'netGain', label: 'Net gain only' },
];

export interface TreeCoverRow extends TreeCoverChangeCountry {
  /** Competition rank by the sort key (position by name when sorted by name). */
  rank: number;
}

/**
 * A net gain country: at least 100,000 ha of tree cover in 2000 and a positive net change from
 * 2000 to 2020. The same definition the dataset's count uses.
 */
export function isNetGainCountry({ extent2000, net }: TreeCoverChangeCountry): boolean {
  return extent2000 >= MIN_BASELINE_HECTARES && net > 0;
}

/** Countries sorted by the key, with competition ranks; the filter keeps net gain countries only. */
export function buildTreeCoverRows(
  countries: readonly TreeCoverChangeCountry[],
  sort: TreeCoverSort = DEFAULT_TREE_COVER_SORT,
  filter: TreeCoverFilter = 'all',
): TreeCoverRow[] {
  const direction = sort.order === 'ascending' ? 1 : -1;
  const sorted = countries
    .filter((country) => filter === 'all' || isNetGainCountry(country))
    .sort((a, b) =>
      sort.key === 'name'
        ? direction * a.name.localeCompare(b.name, 'en')
        : direction * (a[sort.key] - b[sort.key]) || a.name.localeCompare(b.name, 'en'),
    );

  let previous: number | undefined;
  let previousRank = 0;
  return sorted.map((country, index) => {
    if (sort.key === 'name') {
      return { ...country, rank: index + 1 };
    }
    const value = country[sort.key];
    const rank = value === previous ? previousRank : index + 1;
    previous = value;
    previousRank = rank;
    return { ...country, rank };
  });
}

/**
 * The largest gains and the largest losses for the diverging chart, largest gain first and
 * largest loss last. Countries with no change draw nothing and are left out.
 */
export function largestTreeCoverChanges(
  countries: readonly TreeCoverChangeCountry[],
  size = TREE_COVER_CHART_SIZE,
): TreeCoverChangeCountry[] {
  const byNet = [...countries].sort((a, b) => b.net - a.net || a.name.localeCompare(b.name, 'en'));
  const gains = byNet.filter(({ net }) => net > 0).slice(0, size);
  const losses = byNet
    .filter(({ net }) => net < 0)
    .reverse()
    .slice(0, size)
    .reverse();
  return [...gains, ...losses];
}

const signedFormatter = new Intl.NumberFormat('en-US', {
  signDisplay: 'exceptZero',
  maximumFractionDigits: 0,
});

const signedSmallFormatter = new Intl.NumberFormat('en-US', {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Signed thousand hectares with the real minus sign: `+30,000`, `−50,000`, `+0.4`, `0`. */
export function formatSignedThousandHectares(hectares: number): string {
  const thousands = hectares / 1_000;
  const magnitude = Math.abs(thousands);
  const formatter = magnitude > 0 && magnitude < 10 ? signedSmallFormatter : signedFormatter;
  return formatter.format(thousands).replace('-', MINUS_SIGN);
}

/** Thousand hectares: `150,000`, and `0.4` below 10. */
export function formatThousandHectaresText(hectares: number): string {
  return formatThousandHectaresValue(hectares / 1_000);
}

const signedMegahectares = new Intl.NumberFormat('en-US', {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Signed million hectares with two decimals and the real minus sign: `+1.50`, `−12.30`. */
export function formatSignedMegahectares(hectares: number): string {
  return signedMegahectares.format(hectares / 1_000_000).replace('-', MINUS_SIGN);
}

export interface TreeCoverSummary {
  /** The whole sentence of the satellite view. */
  sentence: string;
}

/**
 * The satellite sentence, derived from the payload: global gain and net loss, how many countries
 * with at least 100,000 ha of tree cover in 2000 gained more than they lost, and the caveat that
 * tree cover is not forest.
 */
export function deriveTreeCoverSummary(data: TreeCoverChangeData): TreeCoverSummary {
  const gain = formatOneDecimal(data.globalGain / 1_000_000);
  const netLoss = formatOneDecimal(Math.abs(data.globalNet) / 1_000_000);
  const period = `${data.startYear} to ${data.endYear}`;
  const threshold = formatWhole(MIN_BASELINE_HECTARES);
  const direction = data.globalNet < 0 ? 'a net loss' : 'a net gain';
  const count = data.netGainCountries;
  return {
    sentence:
      `Satellites see ${gain} million hectares of tree cover gain and ${direction} of ${netLoss} ` +
      `million hectares from ${period}; ${count} countries with at least ${threshold} ha of tree ` +
      'cover in 2000 gained more than they lost. It measures any tree cover, plantations and ' +
      'regrowth included, so it does not match the FAO forest figures above.',
  };
}
