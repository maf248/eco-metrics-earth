import type { ReactNode } from 'react';

import { RankingTable, type RankingColumn } from '@/components/RankingTable';
import {
  RANKING_MIN_FIRST_AREA_HA,
  roundPercent,
  type ForestRankingKey,
  type ForestRankingRow,
  type ForestRankingSort,
} from '@/lib/forestChange';
import { formatSignedPercent, formatSignedWhole, formatWhole } from '@/lib/formatNumber';

interface ForestRankingTableProps {
  rows: readonly ForestRankingRow[];
  /** Countries the percentage measure does not rank (listed after the ranked ones). */
  unrankedByPercent: number;
  startYear: number;
  endYear: number;
  sort: ForestRankingSort;
  onSortChange: (sort: ForestRankingSort) => void;
  /** Entity code of the selected country, or `null`. */
  selectedCode: string | null;
  /** Called with a row's entity code when its country button is activated. */
  onSelect: (code: string) => void;
}

const THOUSAND = 1_000;
const MEASURE_LABELS: Record<ForestRankingKey, string> = {
  hectares: 'net change in forest area',
  percent: 'percentage change in forest area',
};

/** The note under the table: who is ranked by percentage, and how many countries are not. */
export function rankingThresholdNote(startYear: number, unranked: number): string {
  const threshold = formatWhole(RANKING_MIN_FIRST_AREA_HA / 1_000_000);
  const base = `Percentage change is ranked only for countries with at least ${threshold} million hectares of forest in ${startYear}`;
  if (unranked === 0) {
    return `${base}.`;
  }
  const countries = unranked === 1 ? '1 country is' : `${formatWhole(unranked)} countries are`;
  return `${base} (${countries} listed after the ranked ones).`;
}

function measureHeader(label: string, unit: string): ReactNode {
  return (
    <span className="flex flex-col items-end">
      <span className="sm:whitespace-nowrap">{label}</span>
      <span className="text-xs font-normal">{unit}</span>
    </span>
  );
}

/**
 * The countries of the forest change map ranked by net or percentage change. The first press on
 * a column lists the largest loss first.
 */
export function ForestRankingTable({
  unrankedByPercent,
  startYear,
  endYear,
  sort,
  ...props
}: Readonly<ForestRankingTableProps>) {
  const columns: RankingColumn<ForestRankingRow, ForestRankingKey>[] = [
    {
      key: 'hectares',
      header: measureHeader('Net change', 'thousand ha'),
      format: ({ hectares }) => (hectares === null ? null : formatSignedWhole(hectares / THOUSAND)),
    },
    {
      key: 'percent',
      header: measureHeader('Change', `% of ${startYear}`),
      format: ({ percent }) =>
        percent === null ? null : formatSignedPercent(roundPercent(percent)),
    },
  ];

  return (
    <RankingTable
      {...props}
      columns={columns}
      placeOf={({ entity }) => entity}
      placeHeader="Country"
      sort={sort}
      firstOrder="ascending"
      caption={`Countries ranked by ${MEASURE_LABELS[sort.key]}, ${startYear} to ${endYear}`}
      srLabel="countries ranked by change in forest area"
      testId="forest-ranking"
      note={rankingThresholdNote(startYear, unrankedByPercent)}
    />
  );
}
