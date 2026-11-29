'use client';

import { useEffect, useRef } from 'react';

import { CountryFlag } from '@/components/CountryFlag';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import { formatWhole } from '@/lib/formatNumber';
import { scrollRowIntoRegion } from '@/lib/scrollRowIntoRegion';
import {
  THREATENED_MEASURES,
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

const EMPTY_CELL = '—';
const CELL_CLASS_NAME = 'px-1 py-1.5 text-right last:pr-3 sm:px-3';

function formatCount(value: number | null): string {
  return value === null ? EMPTY_CELL : formatWhole(value);
}

/**
 * Countries ranked by the sorted measure, as indexable, keyboard-reachable text: the comparison
 * the map shows, collapsed under "View data table", with a column per group and the total. The
 * selected country's row is highlighted and kept in view; a dash is a value the source does not
 * report.
 */
export function ThreatenedRankingTable({
  rows,
  year,
  sort,
  onSortChange,
  selectedCode,
  onSelect,
}: ThreatenedRankingTableProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  const selectedRowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
  }, [selectedCode, sort]);

  const label = THREATENED_MEASURES.find(({ value }) => value === sort.measure)?.label ?? '';
  const caption = `Countries ranked by threatened species (${label.toLowerCase()}), ${year}`;

  return (
    <DataTableDisclosure
      srLabel="countries ranked by threatened species"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          scrollRowIntoRegion(regionRef.current, selectedRowRef.current);
        }
      }}
    >
      <ScrollRegion
        label={caption}
        className="relative mt-2 max-h-96"
        testId="threatened-ranking-region"
        ref={regionRef}
      >
        <table className="w-full min-w-xl border-separate border-spacing-0 text-[13px] tabular-nums sm:text-sm">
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
                Country
              </th>
              {THREATENED_MEASURES.map(({ value, label: header }) => (
                <SortHeader
                  key={value}
                  active={sort.measure === value}
                  order={sort.order}
                  onSort={(order) => onSortChange({ measure: value, order })}
                  className="px-1 py-1 text-right font-semibold last:pr-3 sm:px-3"
                >
                  {header}
                </SortHeader>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ rank, country, total }) => {
              const selected = country.code === selectedCode;
              const iso2 = iso2ForEntityCode(country.code);
              return (
                <tr
                  key={country.code}
                  ref={selected ? selectedRowRef : undefined}
                  aria-current={selected ? 'true' : undefined}
                  className={`*:border-b *:border-line-subtle last:*:border-b-0 ${selected ? 'bg-hover' : ''}`}
                >
                  <td
                    className={`${CELL_CLASS_NAME} ${selected ? 'font-semibold text-accent' : 'text-fg-muted'}`}
                  >
                    {rank ?? EMPTY_CELL}
                  </td>
                  <th scope="row" className="px-0.5 py-0.5 text-left font-medium text-fg sm:px-1">
                    <button
                      type="button"
                      onClick={() => onSelect(country.code)}
                      aria-pressed={selected}
                      className={`flex min-h-11 w-full items-center gap-1.5 rounded-md px-1 text-left hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:gap-2 sm:px-2 ${selected ? 'text-accent' : ''}`}
                    >
                      <CountryFlag iso2={iso2} lazy />
                      <span className="hyphens-auto">{country.name}</span>
                    </button>
                  </th>
                  <td className={`${CELL_CLASS_NAME} text-fg-body`}>{formatCount(total)}</td>
                  <td className={`${CELL_CLASS_NAME} text-fg-body`}>
                    {formatCount(country.mammals)}
                  </td>
                  <td className={`${CELL_CLASS_NAME} text-fg-body`}>
                    {formatCount(country.birds)}
                  </td>
                  <td className={`${CELL_CLASS_NAME} text-fg-body`}>{formatCount(country.fish)}</td>
                  <td className={`${CELL_CLASS_NAME} text-fg-body`}>
                    {formatCount(country.plants)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollRegion>
      <p className="mt-2 text-xs text-fg-muted" data-testid="threatened-ranking-note">
        A dash means the source reports no value. The total is shown only for countries that report
        all four groups.
      </p>
    </DataTableDisclosure>
  );
}
