import { formatShare, formatWhole } from '@/lib/formatNumber';
import { IUCN_CATEGORY_CODES } from '@eco-metrics/shared';
import type {
  IucnCategoryCode,
  IucnCategoryCounts,
  RedListData,
  SpeciesGroupId,
} from '@eco-metrics/shared';

const EMPTY_CELL = '—';

/** Full names of the Red List categories, as the IUCN spells them. */
export const IUCN_CATEGORY_NAMES: Record<IucnCategoryCode, string> = {
  LC: 'Least Concern',
  NT: 'Near Threatened',
  VU: 'Vulnerable',
  EN: 'Endangered',
  CR: 'Critically Endangered',
  EW: 'Extinct in the Wild',
  EX: 'Extinct',
  DD: 'Data Deficient',
};

/**
 * Groups with under 80% of their described species assessed: they carry an asterisk and a
 * footnote.
 */
export const ASTERISK_GROUP_IDS: ReadonlySet<SpeciesGroupId> = new Set<SpeciesGroupId>([
  'fishes',
  'insects',
  'plants',
  'fungi',
]);

export const ASTERISK_FOOTNOTE =
  'Under 80% of the described species in this group have been assessed, so its figures may not represent the whole group.';

export const PERCENT_NOTE =
  '% threatened is threatened species divided by assessed species, leaving out those classed as extinct or data deficient. It assumes data deficient species are as threatened as the rest.';

/** Species assessed: the sum of the eight category counts (no total is served). */
export function assessedOf(counts: IucnCategoryCounts): number {
  return IUCN_CATEGORY_CODES.reduce((sum, code) => sum + counts[code], 0);
}

/** Species classed as critically endangered, endangered or vulnerable. */
export function threatenedOf(counts: IucnCategoryCounts): number {
  return counts.CR + counts.EN + counts.VU;
}

/**
 * The best estimate of a group's share of threatened species:
 * `(CR + EN + VU) / (assessed - EX - DD)`. `null` for a zero denominator (never 0%).
 */
export function percentThreatened(counts: IucnCategoryCounts): number | null {
  const denominator = assessedOf(counts) - counts.EX - counts.DD;
  if (denominator <= 0) {
    return null;
  }
  return (threatenedOf(counts) / denominator) * 100;
}

/** `26.5%`, or an em dash when there is no percentage. */
export function formatPercentThreatened(percent: number | null): string {
  return percent === null ? EMPTY_CELL : `${formatShare(percent)}%`;
}

/** Share of the assessed species: one decimal, `< 0.1%` below 0.1 for a non-zero count. */
export function formatCategoryShare(count: number, assessed: number): string {
  if (assessed <= 0) {
    return EMPTY_CELL;
  }
  const share = (count / assessed) * 100;
  if (count > 0 && share < 0.1) {
    return '< 0.1%';
  }
  return `${formatShare(share)}%`;
}

export interface KeyFigure {
  id: 'assessed' | 'threatened' | 'extinct' | 'extinct-in-the-wild';
  label: string;
  /** The number in full, with thousands separators. */
  value: string;
  /** One short line under the value. */
  detail: string;
}

/** The four key figures of the page, derived from the shown red list payload. */
export function buildKeyFigures({ counts }: Pick<RedListData, 'counts'>): KeyFigure[] {
  const assessed = assessedOf(counts);
  const threatened = threatenedOf(counts);
  return [
    {
      id: 'assessed',
      label: 'Species assessed',
      value: formatWhole(assessed),
      detail: `${formatCategoryShare(threatened, assessed)} of them are threatened`,
    },
    {
      id: 'threatened',
      label: 'Threatened species',
      value: formatWhole(threatened),
      detail: 'Critically endangered, endangered or vulnerable',
    },
    {
      id: 'extinct',
      label: 'Extinct species',
      value: formatWhole(counts.EX),
      detail: 'Classed as extinct',
    },
    {
      id: 'extinct-in-the-wild',
      label: 'Extinct in the wild',
      value: formatWhole(counts.EW),
      detail: 'Alive only in captivity or well outside their past range',
    },
  ];
}

export interface LegendRow {
  code: IucnCategoryCode;
  name: string;
  count: number;
  /** Share of assessed species, text. */
  share: string;
  /** CSS custom property of the category color. */
  token: string;
}

/** One row per category in the fixed order, for the donut legend table. */
export function buildLegendRows({ counts }: Pick<RedListData, 'counts'>): LegendRow[] {
  const assessed = assessedOf(counts);
  return IUCN_CATEGORY_CODES.map((code) => ({
    code,
    name: IUCN_CATEGORY_NAMES[code],
    count: counts[code],
    share: formatCategoryShare(counts[code], assessed),
    token: `iucn-${code.toLowerCase()}`,
  }));
}

export type GroupMeasure = 'percent' | 'extinct';

export interface GroupRow {
  id: SpeciesGroupId;
  name: string;
  assessed: number;
  threatened: number;
  percent: number | null;
  extinct: number;
  extinctInTheWild: number;
  dataDeficient: number;
  /** True for the groups with too few of their species assessed. */
  asterisk: boolean;
}

/** One row per group, in the payload's order. */
export function buildGroupRows({ groups }: Pick<RedListData, 'groups'>): GroupRow[] {
  return groups.map(({ id, name, counts }) => ({
    id,
    name,
    assessed: assessedOf(counts),
    threatened: threatenedOf(counts),
    percent: percentThreatened(counts),
    extinct: counts.EX,
    extinctInTheWild: counts.EW,
    dataDeficient: counts.DD,
    asterisk: ASTERISK_GROUP_IDS.has(id),
  }));
}

/** The value a measure sorts by; a missing percentage sorts last. */
export function measureValue(row: GroupRow, measure: GroupMeasure): number {
  return measure === 'percent' ? (row.percent ?? -1) : row.extinct;
}

/** Rows sorted by the measure, highest first (ties keep the payload's order). */
export function sortGroupRows(rows: readonly GroupRow[], measure: GroupMeasure): GroupRow[] {
  return [...rows].sort((a, b) => measureValue(b, measure) - measureValue(a, measure));
}

/** A group's name, with an asterisk when too few of its species are assessed. */
export function groupLabel(row: Pick<GroupRow, 'name' | 'asterisk'>): string {
  return row.asterisk ? `${row.name}*` : row.name;
}
