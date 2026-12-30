import { useEffect, useRef } from 'react';

import { CountryFlag } from '@/components/CountryFlag';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import type { BurnedMeasure, BurnedRankingRow, RankingOrder } from '@/lib/burnedArea';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';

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

/**
 * The comparison the map shows as indexable, keyboard-reachable text, collapsed under "View data
 * table". The selected place's row is marked and kept in view.
 */
export function BurnedAreaRankingTable({
  rows,
  measure,
  year,
  order,
  onOrderChange,
  selectedCode,
  onSelect,
}: Readonly<BurnedAreaRankingTableProps>) {
  const regionRef = useRef<HTMLDivElement>(null);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);
  const keepSelectedInView = (): void =>
    scrollRowIntoRegion(regionRef.current, selectedRowRef.current);

  useEffect(() => {
    scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
  }, [selectedCode, measure, year, order]);

  const caption = `${CAPTIONS[measure]}, ${year}`;

  return (
    <DataTableDisclosure
      srLabel="places ranked"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          keepSelectedInView();
        }
      }}
    >
      <ScrollRegion
        label={caption}
        className="relative mt-2 max-h-96"
        testId="burned-area-ranking-region"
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
                className="px-1 py-1 pr-3 text-right font-semibold sm:px-3"
              >
                {VALUE_HEADERS[measure]}
              </SortHeader>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ rank, entity, text }) => {
              const selected = entity.code === selectedCode;
              return (
                <tr
                  key={entity.code}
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
                      onClick={() => onSelect(entity.code)}
                      aria-pressed={selected}
                      className={`flex min-h-11 w-full items-center gap-1.5 rounded-md px-1 text-left hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:gap-2 sm:px-2 ${selected ? 'text-accent' : ''}`}
                    >
                      <CountryFlag iso2={entity.iso2} lazy />
                      <span className="hyphens-auto">{entity.name}</span>
                    </button>
                  </th>
                  <td className="px-1 py-1.5 pr-3 text-right text-fg-body sm:px-3">{text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollRegion>
    </DataTableDisclosure>
  );
}
