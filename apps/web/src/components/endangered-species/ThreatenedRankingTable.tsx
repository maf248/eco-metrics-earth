import { RankingTable, type RankingColumn } from '@/components/RankingTable';
import { formatWhole } from '@/lib/formatNumber';
import {
  THREATENED_MEASURES,
  type ThreatenedMeasure,
  type ThreatenedRankingRow,
  type ThreatenedSort,
} from '@/lib/threatenedSpecies';
import { iso2ForEntityCode } from '@eco-metrics/shared';

interface ThreatenedRankingTableProps {
  rows: readonly ThreatenedRankingRow[];
  year: number;
  sort: ThreatenedSort;
  onSortChange: (sort: ThreatenedSort) => void;
  /** Code of the selected country, or `null`. */
  selectedCode: string | null;
  /** Called with a row's code when its country button is activated. */
  onSelect: (code: string) => void;
}

const COLUMNS = THREATENED_MEASURES.map(
  ({ value: key, label }): RankingColumn<ThreatenedRankingRow, ThreatenedMeasure> => ({
    key,
    header: label,
    format: ({ country, total }) => {
      const count = key === 'total' ? total : country[key];
      return count === null ? null : formatWhole(count);
    },
  }),
);

/** The countries of the map ranked by threatened species, with a column per group and the total. */
export function ThreatenedRankingTable({
  year,
  sort: { measure, order },
  onSortChange,
  ...props
}: Readonly<ThreatenedRankingTableProps>) {
  const label = THREATENED_MEASURES.find(({ value }) => value === measure)?.label ?? '';

  return (
    <RankingTable
      {...props}
      columns={COLUMNS}
      placeOf={({ country: { code, name } }) => ({ code, name, iso2: iso2ForEntityCode(code) })}
      placeHeader="Country"
      sort={{ key: measure, order }}
      onSortChange={({ key, order: next }) => onSortChange({ measure: key, order: next })}
      caption={`Countries ranked by threatened species (${label.toLowerCase()}), ${year}`}
      srLabel="countries ranked by threatened species"
      testId="threatened-ranking"
      wide
      note="A dash means the source reports no value. The total is shown only for countries that report all four groups."
    />
  );
}
