'use client';

import { useEffect, useRef } from 'react';

import { CountryFlag } from '@/components/CountryFlag';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import {
  formatAirValue,
  type AirMeasure,
  type AirRankingRow,
  type RankingOrder,
} from '@/lib/airPollution';
import { formatOneDecimal } from '@/lib/formatNumber';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';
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

const CELL_CLASS_NAME = 'px-1 py-1.5 text-right text-fg-body last:pr-3 sm:px-3';

const CAPTIONS: Record<AirMeasure, string> = {
  pm25: 'Places ranked by PM2.5',
  yearsLost: 'Places ranked by years of life lost to air pollution',
};

const VALUE_HEADERS: Record<AirMeasure, string> = { pm25: 'PM2.5', yearsLost: 'Life lost' };

/**
 * The comparison the map shows as indexable, keyboard-reachable text, collapsed under "View data
 * table". The selected place's row is marked and kept in view.
 */
export function AirRankingTable({
  rows,
  measure,
  year,
  order,
  onOrderChange,
  selectedCode,
  onSelect,
}: Readonly<AirRankingTableProps>) {
  const regionRef = useRef<HTMLDivElement>(null);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
  }, [selectedCode, measure, year, order]);

  const caption = `${CAPTIONS[measure]}, ${year}`;
  const withMultiple = measure === 'pm25';

  return (
    <DataTableDisclosure
      srLabel="places ranked"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
        }
      }}
    >
      <ScrollRegion
        label={caption}
        className="relative mt-2 max-h-96"
        testId="air-ranking-region"
        ref={regionRef}
      >
        {/* Borders on the cells: a collapsed border scrolls away from the sticky header. */}
        <table className="w-full border-separate border-spacing-0 text-[13px] tabular-nums sm:text-sm">
          <caption className="px-3 py-2 text-left font-medium text-fg">{caption}</caption>
          <thead className="sticky top-0 z-10 bg-surface-card">
            <tr className="text-fg *:border-b *:border-line-strong">
              <th scope="col" className="w-7 px-1 py-2 text-right font-semibold sm:w-12 sm:px-3">
                <span aria-hidden="true" className="sm:hidden">
                  #
                </span>
                <span className="sr-only sm:not-sr-only">Rank</span>
              </th>
              <th scope="col" className="px-1.5 py-2 text-left font-semibold sm:px-3">
                Place
              </th>
              <SortHeader
                active
                order={order}
                onSort={onOrderChange}
                className="px-1 py-1 text-right font-semibold last:pr-3 sm:px-3"
              >
                {VALUE_HEADERS[measure]}
              </SortHeader>
              {withMultiple ? (
                <th scope="col" className="px-1 py-2 pr-3 text-right font-semibold sm:px-3">
                  × guideline
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ rank, place, value }) => {
              const selected = place.code === selectedCode;
              return (
                <tr
                  key={place.code}
                  ref={selected ? selectedRowRef : undefined}
                  aria-current={selected ? 'true' : undefined}
                  className={`*:border-b *:border-line-subtle last:*:border-b-0 ${selected ? 'bg-hover' : ''}`}
                >
                  <td
                    className={`px-1 py-1.5 text-right sm:px-3 ${selected ? 'font-semibold text-accent' : 'text-fg-muted'}`}
                  >
                    {rank}
                  </td>
                  <th scope="row" className="px-0.5 py-0.5 text-left font-medium text-fg sm:px-1">
                    <button
                      type="button"
                      onClick={() => onSelect(place.code)}
                      aria-pressed={selected}
                      className={`flex min-h-11 w-full items-center gap-1.5 rounded-md px-1 text-left hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:gap-2 sm:px-2 ${selected ? 'text-accent' : ''}`}
                    >
                      <CountryFlag iso2={place.iso2} lazy />
                      <span className="hyphens-auto">{place.name}</span>
                    </button>
                  </th>
                  <td className={CELL_CLASS_NAME}>{formatAirValue(value, measure)}</td>
                  {withMultiple ? (
                    <td className={CELL_CLASS_NAME}>
                      {formatOneDecimal(value / WHO_PM25_GUIDELINE)}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollRegion>
    </DataTableDisclosure>
  );
}
