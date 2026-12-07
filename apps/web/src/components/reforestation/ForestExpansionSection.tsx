'use client';

import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { CountryCombobox, type CountryOption } from '@/components/CountryCombobox';
import { DataAttribution } from '@/components/DataAttribution';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { NavigationLink } from '@/components/NavigationLink';
import { OriginCredit } from '@/components/OriginCredit';
import { RegionSelect } from '@/components/plastic-pollution/RegionSelect';
import { RowDataTable } from '@/components/RowDataTable';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import {
  buildCountryPeriodRows,
  buildExpansionRows,
  DEFAULT_EXPANSION_SORT,
  defaultExpansionCountry,
  EXPANSION_UNIT_TITLES,
  expansionPeriodOptions,
  EXPANSION_RANKING_SIZE,
  formatExpansionValue,
  periodExpansionUnit,
  rankingExpansionUnit,
  topExpansionRows,
  type ExpansionSort,
  type ExpansionSortKey,
} from '@/lib/forestExpansion';
import { buildForestExpansionPeriodOption } from '@/lib/forestExpansionPeriodOption';
import {
  buildForestExpansionRankingOption,
  forestExpansionBarsHeight,
} from '@/lib/forestExpansionRankingOption';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import type { ReforestationPayload } from '@/lib/reforestation';
import type { ForestExpansionData } from '@eco-metrics/shared';

interface ForestExpansionSectionProps {
  data: ReforestationPayload<ForestExpansionData>;
}

const EMPTY_CELL = '—';
/** Room for the wrapped legend under the bars. */
const LEGEND_ALLOWANCE = 56;

const COLUMNS: readonly { key: Exclude<ExpansionSortKey, 'name'>; name: string }[] = [
  { key: 'expansion', name: 'Expansion' },
  { key: 'afforestation', name: 'Afforestation' },
  { key: 'natural', name: 'Natural expansion' },
  { key: 'deforestation', name: 'Deforestation' },
];

const thousand = (hectares: number): string => formatExpansionValue(hectares, 'thousand');
const cell = (value: number | null): string => (value === null ? EMPTY_CELL : thousand(value));

/**
 * Forest expansion by country (FAO assessment, through Our World in Data): the countries with the
 * largest expansion in a chosen period, with a sortable table of every reporting country, and one
 * country across the periods with its deforestation alongside. The period and the country are
 * independent component state; nothing is fetched on interaction and no world total is shown.
 */
export function ForestExpansionSection({
  data: { data, meta },
}: Readonly<ForestExpansionSectionProps>) {
  const { periods, entities } = data;
  const periodChoices = useMemo(
    () =>
      expansionPeriodOptions(periods).map(({ value, label }) => ({
        id: String(value),
        name: label,
      })),
    [periods],
  );
  const [periodIndex, setPeriodIndex] = useState(periods.length - 1);
  const [sort, setSort] = useState<ExpansionSort>(DEFAULT_EXPANSION_SORT);
  const [code, setCode] = useState(() => defaultExpansionCountry(data));
  const period = periods[periodIndex];

  const top = useMemo(() => topExpansionRows(entities, periodIndex), [entities, periodIndex]);
  const rows = useMemo(
    () => buildExpansionRows(entities, periodIndex, sort),
    [entities, periodIndex, sort],
  );
  const rankingUnit = useMemo(() => rankingExpansionUnit(top), [top]);
  const rankingOption = useMemo(
    () => buildForestExpansionRankingOption(top, period, rankingUnit),
    [top, period, rankingUnit],
  );
  const countryOptions = useMemo<CountryOption[]>(
    () => entities.map(({ code: entityCode, name, iso2 }) => ({ code: entityCode, name, iso2 })),
    [entities],
  );
  const entity = entities.find((candidate) => candidate.code === code) ?? entities[0];
  const periodUnit = useMemo(() => periodExpansionUnit(entity), [entity]);
  const periodOption = useMemo(
    () => buildForestExpansionPeriodOption(entity, periods, periodUnit),
    [entity, periods, periodUnit],
  );
  const periodRows = useMemo(() => buildCountryPeriodRows(entity, periods), [entity, periods]);
  const height = `${forestExpansionBarsHeight(top.length) + LEGEND_ALLOWANCE}px`;
  const rankingTitle = `Countries with the largest forest expansion, ${period.id} (${EXPANSION_UNIT_TITLES[rankingUnit]})`;

  return (
    <>
      <p className="text-sm text-fg-secondary">
        Forest expansion is the forest area a country gains in a year, on average, in each reporting
        period of the FAO assessment. Afforestation is forest established by planting or seeding;
        natural expansion is the rest, forest that grows by itself, for example on abandoned land.
      </p>

      <div className="mt-4">
        <RegionSelect
          label="Period"
          hiddenLabel="for the forest expansion ranking"
          options={periodChoices}
          value={String(periodIndex)}
          onChange={(id) => setPeriodIndex(Number(id))}
        />
      </div>

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {rankingTitle}
      </h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={top.length}>
          <LazyBarEChart option={rankingOption} rows={top.length} />
        </RenderWhenVisible>
      </div>
      <p role="status" className="sr-only">
        {`Showing the ${Math.min(EXPANSION_RANKING_SIZE, rows.length)} countries with the largest forest expansion in ${period.id}`}
      </p>

      <DataTableDisclosure srLabel="forest expansion by country">
        <ScrollRegion
          label={`Forest expansion by country, ${period.id}`}
          className="mt-2 max-h-96"
          testId="forest-expansion-region"
        >
          <table className="w-full min-w-72 border-separate border-spacing-0 text-sm tabular-nums">
            <caption className="px-3 py-2 text-left font-medium text-fg">
              {`Forest expansion by country, ${period.id}, in thousand hectares a year. ${rows.length} countries reported an expansion value. The rank follows the column the table is sorted by; an em dash is a value the country did not report, or a natural expansion that cannot be derived.`}
            </caption>
            <thead className="sticky top-0 z-10 bg-surface-card">
              <tr className="text-fg *:border-b *:border-line-strong">
                <th scope="col" className="w-10 px-3 py-2 text-right font-semibold">
                  <span aria-hidden="true" className="sm:hidden">
                    #
                  </span>
                  <span className="sr-only sm:not-sr-only">Rank</span>
                </th>
                <SortHeader
                  active={sort.key === 'name'}
                  order={sort.order}
                  firstOrder="ascending"
                  onSort={(order) => setSort({ key: 'name', order })}
                  className="px-3 py-1 text-left font-semibold"
                >
                  Country
                </SortHeader>
                {COLUMNS.map(({ key, name }) => (
                  <SortHeader
                    key={key}
                    active={sort.key === key}
                    order={sort.order}
                    onSort={(order) => setSort({ key, order })}
                    className="px-3 py-1 text-right font-semibold"
                  >
                    <span className="flex flex-col items-end">
                      <span>{name}</span>
                      <span className="text-xs font-normal">thousand ha a year</span>
                    </span>
                  </SortHeader>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code} className="*:border-b *:border-line-subtle last:*:border-b-0">
                  <td className="px-3 py-2 text-right text-fg-muted">{row.rank}</td>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-fg">
                    {row.name}
                  </th>
                  <td className="px-3 py-2 text-right text-fg-body">{thousand(row.expansion)}</td>
                  <td className="px-3 py-2 text-right text-fg-body">{cell(row.afforestation)}</td>
                  <td className="px-3 py-2 text-right text-fg-body">{cell(row.natural)}</td>
                  <td className="px-3 py-2 text-right text-fg-body">{cell(row.deforestation)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </DataTableDisclosure>

      <div className="mt-8 border-t border-line-subtle pt-2">
        <div className="mt-4">
          <CountryCombobox
            label="Country for forest expansion across periods"
            options={countryOptions}
            value={entity.code}
            onChange={setCode}
          />
        </div>
        <ChartPanel
          title={`${entity.name}: forest expansion and deforestation by period (${EXPANSION_UNIT_TITLES[periodUnit]})`}
          description="Columns are the expansion, split into afforestation and natural expansion; the line is the deforestation of the same period."
          option={periodOption}
          palette="forestExpansion"
          kind="columns"
          deferred
          chartKey={entity.code}
          announcement={`Showing forest expansion and deforestation by period for ${entity.name}`}
        />
        <RowDataTable
          caption={`${entity.name}: forest expansion by period, in thousand hectares a year`}
          entityName={`${entity.name} forest expansion by period`}
          srLabel="forest expansion of one country by period"
          rowHeaderLabel="Period"
          rowHeader={(row) => row.period}
          rowKey={(row) => row.period}
          rows={periodRows}
          columns={[
            {
              header: 'Expansion',
              format: (row) => (row.expansion === null ? null : thousand(row.expansion)),
            },
            {
              header: 'Afforestation',
              format: (row) => (row.afforestation === null ? null : thousand(row.afforestation)),
            },
            {
              header: 'Natural expansion',
              format: (row) => (row.natural === null ? null : thousand(row.natural)),
            },
            {
              header: 'Deforestation',
              format: (row) => (row.deforestation === null ? null : thousand(row.deforestation)),
            },
          ]}
        />
      </div>

      <ul
        className="mt-4 list-disc space-y-1 pl-5 text-sm text-fg-muted"
        data-testid="forest-expansion-notes"
      >
        <li>
          Only the countries that reported to the FAO are listed, and the set differs by period.
          Some countries report an expansion of zero. There is no world total here: adding the
          reporting countries would not give a global figure.
        </li>
        <li>
          Periods are five-year or ten-year reporting periods of the FAO assessment; each value is
          an annual average.
        </li>
        <li>
          Expansion is not the same as restoration, and neither is the tree cover gain seen from
          satellites in the next section. A natural expansion is the expansion minus the
          afforestation, and is left blank when the two reports do not agree.
        </li>
      </ul>
      <p className="mt-3 text-sm text-fg-body">
        For forest area, tree cover loss and the net change by country, see{' '}
        <NavigationLink href="/deforestation/" className={LINK_CLASS_NAME}>
          Deforestation
        </NavigationLink>
        .
      </p>

      <DataAttribution
        testId="forest-expansion-attribution"
        meta={meta}
        extra={
          <OriginCredit
            origin={data.origin}
            shownAbove={meta.source}
            testId="forest-expansion-origin"
          />
        }
      />
    </>
  );
}
