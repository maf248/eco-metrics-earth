import type { ReactNode } from 'react';

import { RankingTable, type RankingColumn } from '@/components/RankingTable';
import type { Co2RankingRow, RankingKey, RankingSort } from '@/lib/co2Ranking';
import { formatPerCapita, formatTotal } from '@/lib/formatNumber';

interface Co2RankingTableProps {
  rows: readonly Co2RankingRow[];
  year: number;
  sort: RankingSort;
  onSortChange: (sort: RankingSort) => void;
  /** Entity code of the selected country, or `null`. */
  selectedCode: string | null;
  /** Called with a row's entity code when its country button is activated. */
  onSelect: (code: string) => void;
}

const MEASURE_LABELS: Record<RankingKey, string> = {
  perCapita: 'CO2 emissions per capita',
  total: 'total CO2 emissions',
};

function measureHeader(label: string, unit: string, unitTitle: string): ReactNode {
  return (
    <span className="flex flex-col items-end">
      <span className="sm:whitespace-nowrap">{label}</span>
      <span className="text-xs font-normal">
        <abbr title={unitTitle} className="no-underline">
          {unit}
        </abbr>
      </span>
    </span>
  );
}

const COLUMNS: RankingColumn<Co2RankingRow, RankingKey>[] = [
  {
    key: 'perCapita',
    header: measureHeader('Per capita', 't/person', 'tonnes per person'),
    format: ({ perCapita }) => formatPerCapita(perCapita),
  },
  {
    key: 'total',
    header: measureHeader('Total', 'Mt', 'million tonnes'),
    format: ({ total }) => (total === null ? null : formatTotal(total)),
  },
];

/** The countries of the CO2 map ranked by emissions per capita or total in the selected year. */
export function Co2RankingTable({ year, sort, ...props }: Readonly<Co2RankingTableProps>) {
  const measure = MEASURE_LABELS[sort.key];

  return (
    <RankingTable
      {...props}
      columns={COLUMNS}
      placeOf={({ entity }) => entity}
      placeHeader="Country"
      sort={sort}
      caption={`Countries ranked by ${measure}, ${year}`}
      regionLabel={`Countries ranked by ${measure} in ${year}`}
      srLabel="countries ranked"
      testId="co2-ranking"
    />
  );
}
