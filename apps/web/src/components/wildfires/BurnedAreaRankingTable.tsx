import { RankingTable } from '@/components/RankingTable';
import type { BurnedMeasure, BurnedRankingRow, RankingOrder } from '@/lib/burnedArea';

interface BurnedAreaRankingTableProps {
  rows: readonly BurnedRankingRow[];
  measure: BurnedMeasure;
  year: number;
  order: RankingOrder;
  onOrderChange: (order: RankingOrder) => void;
  /** Entity code of the selected place. */
  selectedCode: string;
  /** Called with a row's entity code when its button is activated. */
  onSelect: (code: string) => void;
}

const CAPTIONS: Record<BurnedMeasure, string> = {
  share: 'Places ranked by share of land burned',
  area: 'Places ranked by hectares burned',
};

const VALUE_HEADERS: Record<BurnedMeasure, string> = { share: '% of land', area: 'Hectares' };

/** The places of the burned area map ranked by the measure it shows, in the same year. */
export function BurnedAreaRankingTable({
  measure,
  year,
  order,
  onOrderChange,
  ...props
}: Readonly<BurnedAreaRankingTableProps>) {
  return (
    <RankingTable
      {...props}
      columns={[{ key: 'value', header: VALUE_HEADERS[measure], format: ({ text }) => text }]}
      placeOf={({ entity }) => entity}
      placeHeader="Place"
      sort={{ key: 'value', order }}
      onSortChange={({ order: next }) => onOrderChange(next)}
      caption={`${CAPTIONS[measure]}, ${year}`}
      srLabel="places ranked"
      testId="burned-area-ranking"
    />
  );
}
