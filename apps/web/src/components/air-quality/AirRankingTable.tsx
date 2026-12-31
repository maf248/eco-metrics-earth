import { RankingTable, type RankingColumn } from '@/components/RankingTable';
import {
  formatAirValue,
  type AirMeasure,
  type AirRankingRow,
  type RankingOrder,
} from '@/lib/airPollution';
import { formatOneDecimal } from '@/lib/formatNumber';
import { WHO_PM25_GUIDELINE } from '@eco-metrics/shared';

interface AirRankingTableProps {
  rows: readonly AirRankingRow[];
  measure: AirMeasure;
  year: number;
  order: RankingOrder;
  onOrderChange: (order: RankingOrder) => void;
  /** Entity code of the selected place. */
  selectedCode: string;
  /** Called with a row's entity code when its button is activated. */
  onSelect: (code: string) => void;
}

const CAPTIONS: Record<AirMeasure, string> = {
  pm25: 'Places ranked by PM2.5',
  yearsLost: 'Places ranked by years of life lost to air pollution',
};

const COLUMNS: Record<AirMeasure, RankingColumn<AirRankingRow, 'value' | 'multiple'>[]> = {
  pm25: [
    { key: 'value', header: 'PM2.5', format: ({ value }) => formatAirValue(value, 'pm25') },
    {
      key: 'multiple',
      header: '× guideline',
      format: ({ value }) => formatOneDecimal(value / WHO_PM25_GUIDELINE),
      sortable: false,
    },
  ],
  yearsLost: [
    {
      key: 'value',
      header: 'Life lost',
      format: ({ value }) => formatAirValue(value, 'yearsLost'),
    },
  ],
};

/** The places of the air pollution map ranked by the measure it shows, in the same year. */
export function AirRankingTable({
  measure,
  year,
  order,
  onOrderChange,
  ...props
}: Readonly<AirRankingTableProps>) {
  return (
    <RankingTable
      {...props}
      columns={COLUMNS[measure]}
      placeOf={({ place }) => place}
      placeHeader="Place"
      sort={{ key: 'value', order }}
      onSortChange={({ order: next }) => onOrderChange(next)}
      caption={`${CAPTIONS[measure]}, ${year}`}
      srLabel="places ranked"
      testId="air-ranking"
    />
  );
}
