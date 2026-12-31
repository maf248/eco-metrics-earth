'use client';

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import { CountryFlag } from '@/components/CountryFlag';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader, type SortOrder } from '@/components/SortHeader';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';

export interface RankingColumn<Row, Key extends string> {
  key: Key;
  header: ReactNode;
  /** Text of the cell; `null` (a value the source does not have) shows an em dash. */
  format: (row: Row) => string | null;
  /** `false` for a column that only informs; sortable when omitted. */
  sortable?: boolean;
}

interface RankingSort<Key extends string> {
  key: Key;
  order: SortOrder;
}

interface RankedPlace {
  code: string;
  name: string;
  iso2: string | null;
}

interface RankingTableProps<Row extends { rank: number | null }, Key extends string> {
  /** Rows in display order; a `null` rank (a row the measure does not rank) shows an em dash. */
  rows: readonly Row[];
  columns: readonly RankingColumn<Row, Key>[];
  /** The place a row is about. */
  placeOf: (row: Row) => RankedPlace;
  /** Header of the column of places. */
  placeHeader: 'Country' | 'Place';
  sort: RankingSort<Key>;
  onSortChange: (sort: RankingSort<Key>) => void;
  /** Order a press gives an inactive column; highest first when omitted. */
  firstOrder?: SortOrder;
  /** Code of the selected place; no row is marked when it is `null` or not in the table. */
  selectedCode: string | null;
  /** Called with a row's code when its place button is activated. */
  onSelect: (code: string) => void;
  /** Says the measure and the period: a new caption brings the selected row into view. */
  caption: string;
  /** Names the scroll region; the caption when omitted. */
  regionLabel?: string;
  /** Said after "View data table", which other tables of the page share. */
  srLabel: string;
  /** Prefix of the test ids: `<testId>-region` and `<testId>-note`. */
  testId: string;
  /** For many columns: gives the table a minimum width, so its region scrolls sideways. */
  wide?: boolean;
  /** Said under the table. */
  note?: string;
}

const EMPTY_CELL = '—';
// The last column keeps sm's 12 px at the right: the region reaches the screen edge below sm.
const CELL_CLASS_NAME = 'px-1 py-1.5 text-right last:pr-3 sm:px-3';
const VALUE_HEADER_CLASS_NAME = 'px-1 text-right font-semibold last:pr-3 sm:px-3';

/**
 * The ranking that accompanies a map: the same comparison as indexable, keyboard-reachable text,
 * collapsed under "View data table". Each place is a toggle button that shares the selection of
 * the map; the selected row is marked and kept in view.
 */
export function RankingTable<Row extends { rank: number | null }, Key extends string>({
  rows,
  columns,
  placeOf,
  placeHeader,
  sort,
  onSortChange,
  firstOrder,
  selectedCode,
  onSelect,
  caption,
  regionLabel = caption,
  srLabel,
  testId,
  wide = false,
  note,
}: Readonly<RankingTableProps<Row, Key>>) {
  const regionRef = useRef<HTMLDivElement>(null);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);

  // The selected row moves when the selection, the measure, the period or the order changes. Not
  // on `rows`: a new array with the same content must not scroll the region while it is read.
  useEffect(() => {
    scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
  }, [selectedCode, caption, sort.key, sort.order]);

  return (
    <DataTableDisclosure
      srLabel={srLabel}
      onToggle={(event) => {
        // A closed table has no layout, so opening it reveals the row too.
        if (event.currentTarget.open) {
          scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
        }
      }}
    >
      <ScrollRegion
        label={regionLabel}
        className="relative mt-2 max-h-96"
        testId={`${testId}-region`}
        ref={regionRef}
      >
        {/* Borders on the cells: a collapsed border scrolls away from the sticky header. */}
        <table
          className={`w-full ${wide ? 'min-w-xl' : ''} border-separate border-spacing-0 text-[13px] tabular-nums sm:text-sm`}
        >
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
                {placeHeader}
              </th>
              {columns.map(({ key, header, sortable = true }) =>
                sortable ? (
                  <SortHeader
                    key={key}
                    active={sort.key === key}
                    order={sort.order}
                    firstOrder={firstOrder}
                    onSort={(order) => onSortChange({ key, order })}
                    className={`${VALUE_HEADER_CLASS_NAME} py-1`}
                  >
                    {header}
                  </SortHeader>
                ) : (
                  <th key={key} scope="col" className={`${VALUE_HEADER_CLASS_NAME} py-2`}>
                    {header}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { code, name, iso2 } = placeOf(row);
              const selected = code === selectedCode;
              return (
                <tr
                  key={code}
                  ref={selected ? selectedRowRef : undefined}
                  aria-current={selected ? 'true' : undefined}
                  className={`*:border-b *:border-line-subtle last:*:border-b-0 ${selected ? 'bg-hover' : ''}`}
                >
                  <td
                    className={`${CELL_CLASS_NAME} ${selected ? 'font-semibold text-accent' : 'text-fg-muted'}`}
                  >
                    {row.rank ?? EMPTY_CELL}
                  </td>
                  <th scope="row" className="px-0.5 py-0.5 text-left font-medium text-fg sm:px-1">
                    <button
                      type="button"
                      onClick={() => onSelect(code)}
                      aria-pressed={selected}
                      className={`flex min-h-11 w-full items-center gap-1.5 rounded-md px-1 text-left hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:gap-2 sm:px-2 ${selected ? 'text-accent' : ''}`}
                    >
                      <CountryFlag iso2={iso2} lazy />
                      <span className="hyphens-auto">{name}</span>
                    </button>
                  </th>
                  {columns.map(({ key, format }) => (
                    <td key={key} className={`${CELL_CLASS_NAME} text-fg-body`}>
                      {format(row) ?? EMPTY_CELL}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollRegion>
      {note ? (
        <p className="mt-2 text-xs text-fg-muted" data-testid={`${testId}-note`}>
          {note}
        </p>
      ) : null}
    </DataTableDisclosure>
  );
}
