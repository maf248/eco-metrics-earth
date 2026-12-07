'use client';

import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';

import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { DataAttribution } from '@/components/DataAttribution';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { MeasureToggle } from '@/components/MeasureToggle';
import { OriginCredit } from '@/components/OriginCredit';
import { CitedCard } from '@/components/reforestation/CitedCard';
import { PledgeProgress } from '@/components/reforestation/PledgeProgress';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import type { ReforestationPayload } from '@/lib/reforestation';
import {
  buildTreeCoverRows,
  DEFAULT_TREE_COVER_SORT,
  deriveTreeCoverSummary,
  formatSignedThousandHectares,
  formatThousandHectaresText,
  isNetGainCountry,
  largestTreeCoverChanges,
  MIN_BASELINE_HECTARES,
  TREE_COVER_FILTER_OPTIONS,
  type TreeCoverFilter,
  type TreeCoverSort,
  type TreeCoverSortKey,
} from '@/lib/treeCoverChange';
import {
  buildTreeCoverChangeOption,
  treeCoverChangeBarsHeight,
} from '@/lib/treeCoverChangeChartOption';
import type { RestorationData } from '@eco-metrics/shared';

interface RestorationSectionProps {
  data: ReforestationPayload<RestorationData>;
}

const countryList = new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' });

/** Room for the wrapped legend under the bars. */
const LEGEND_ALLOWANCE = 40;

const COLUMNS: readonly { key: Exclude<TreeCoverSortKey, 'name'>; name: string }[] = [
  { key: 'extent2000', name: 'Tree cover in 2000' },
  { key: 'gain', name: 'Gain' },
  { key: 'loss', name: 'Loss' },
  { key: 'net', name: 'Net change' },
];

/** "about half" when the largest country holds 45 to 55% of the documented area. */
function shareText(share: number): string {
  return share >= 0.45 && share <= 0.55 ? 'about half' : `${Math.round(share * 100)}%`;
}

/**
 * Pledges and potential: the documented restoration against the pledged area (a meter), the cited
 * potential, carbon and recovery figures, and the satellite view of the net tree cover change of
 * every country, with a ranking table and a net-gain filter. Component state only. All values come
 * from the bundled payload; no regional, marine or freshwater value is shown.
 */
export function RestorationSection({ data: { data, meta } }: Readonly<RestorationSectionProps>) {
  const { pledges, potential, carbon, recovery, treeCoverChange } = data;
  const [filter, setFilter] = useState<TreeCoverFilter>('all');
  const [sort, setSort] = useState<TreeCoverSort>(DEFAULT_TREE_COVER_SORT);
  const summary = useMemo(() => deriveTreeCoverSummary(treeCoverChange), [treeCoverChange]);
  const rows = useMemo(
    () => buildTreeCoverRows(treeCoverChange.countries, sort, filter),
    [treeCoverChange.countries, sort, filter],
  );
  const chartCountries = useMemo(
    () =>
      largestTreeCoverChanges(
        filter === 'all'
          ? treeCoverChange.countries
          : treeCoverChange.countries.filter(isNetGainCountry),
      ),
    [treeCoverChange.countries, filter],
  );
  const option = useMemo(
    () => buildTreeCoverChangeOption(chartCountries, treeCoverChange),
    [chartCountries, treeCoverChange],
  );
  const height = `${treeCoverChangeBarsHeight(chartCountries.length) + LEGEND_ALLOWANCE}px`;
  const { startYear, endYear } = treeCoverChange;
  const period = `${startYear}–${endYear}`;
  const largest = pledges.largestCountry;

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much of the restoration that countries have pledged is documented, what natural
        regeneration could add, and what satellites see happening to tree cover.
      </p>

      <PledgeProgress
        documented={pledges.documentedMillionHectares}
        pledged={pledges.pledgedMillionHectares}
        share={pledges.documentedShare}
        target={pledges.bonnChallenge}
      />
      <p className="mt-3 text-sm text-fg-body" data-testid="restoration-china">
        {largest.name} alone reports {formatOneDecimal(largest.millionHectares)} million hectares,{' '}
        {shareText(largest.millionHectares / pledges.documentedMillionHectares)} of the documented
        area.
      </p>
      <p className="mt-2 text-xs text-fg-muted">
        <OriginCredit origin={pledges.origin} testId="restoration-pledges-credit" />
      </p>

      <ul className="mt-6 grid gap-4 md:grid-cols-3" data-testid="restoration-cards">
        <CitedCard
          testId="restoration-potential-card"
          title="Regeneration potential"
          origin={potential.origin}
        >
          {formatWhole(potential.millionHectares)}&nbsp;million hectares could regenerate naturally,
          taking up about {potential.gigatonnesCarbon}&nbsp;GtC (range{' '}
          {potential.gigatonnesCarbonRange[0]} to {potential.gigatonnesCarbonRange[1]}) over{' '}
          {potential.years} years. {Math.round(potential.topCountriesShare * 100)}% of it is in{' '}
          {countryList.format(potential.topCountries)}.
        </CitedCard>
        <CitedCard
          testId="restoration-carbon-card"
          title="Forest carbon fluxes"
          origin={carbon.origin}
        >
          From {carbon.startYear} to {carbon.endYear}, forests removed {carbon.grossRemovals}
          &nbsp;GtCO2e a year and emitted {carbon.grossEmissions}, a net sink of {carbon.netSink}
          &nbsp;GtCO2e a year. The gross removals are uncertain (plus or minus{' '}
          {carbon.removalsUncertainty}%).
        </CitedCard>
        <CitedCard
          testId="restoration-recovery-card"
          title="Recovery after 20 years"
          origin={recovery.origin}
        >
          Secondary tropical forests reach {recovery.percent}% (range {recovery.percentRange[0]} to{' '}
          {recovery.percentRange[1]}%) of the attributes of old-growth forest after {recovery.years}{' '}
          years.
        </CitedCard>
      </ul>

      <h3 className="mb-2 mt-8 text-lg font-semibold text-fg">
        The satellite view: net tree cover change, {period}
      </h3>
      <p className="text-sm text-fg-body" data-testid="restoration-satellite-sentence">
        {summary.sentence}
      </p>

      <div className="mt-4">
        <MeasureToggle
          legend="Countries in the tree cover change view"
          options={TREE_COVER_FILTER_OPTIONS}
          value={filter}
          onChange={setFilter}
        />
        <p className="mt-2 text-sm text-fg-muted">
          &ldquo;Net gain only&rdquo; lists the countries with at least{' '}
          {formatWhole(MIN_BASELINE_HECTARES)} ha of tree cover in {startYear} and a positive net
          change.
        </p>
      </div>

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {`Largest net tree cover gains and losses, ${period} (million hectares)`}
      </h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={chartCountries.length}>
          <LazyBarEChart option={option} palette="gainLoss" rows={chartCountries.length} />
        </RenderWhenVisible>
      </div>
      <p role="status" className="sr-only">
        {filter === 'all'
          ? 'Showing the largest gains and losses of all countries'
          : `Showing the largest gains of the ${rows.length} net gain countries`}
      </p>

      <DataAttribution
        testId="restoration-attribution"
        meta={meta}
        extra={<OriginCredit origin={treeCoverChange.origin} testId="restoration-origin" />}
      />

      <DataTableDisclosure srLabel="net tree cover change by country">
        <ScrollRegion
          label={`Net tree cover change by country, ${period}`}
          className="mt-2 max-h-96"
          testId="restoration-region"
        >
          <table className="w-full min-w-72 border-separate border-spacing-0 text-sm tabular-nums">
            <caption className="px-3 py-2 text-left font-medium text-fg">
              {`Net tree cover change by country, ${period}, in thousand hectares. ${rows.length} ${filter === 'all' ? 'countries' : 'net gain countries'} listed. The rank follows the column the table is sorted by.`}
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
                      <span className="text-xs font-normal">thousand ha</span>
                    </span>
                  </SortHeader>
                ))}
                <th scope="col" className="hidden px-3 py-2 text-left font-semibold lg:table-cell">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code} className="*:border-b *:border-line-subtle last:*:border-b-0">
                  <td className="px-3 py-2 text-right text-fg-muted">{row.rank}</td>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-fg">
                    {row.name}
                  </th>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatThousandHectaresText(row.extent2000)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatSignedThousandHectares(row.gain)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatSignedThousandHectares(-row.loss)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatSignedThousandHectares(row.net)}
                  </td>
                  <td className="hidden px-3 py-2 text-left text-fg-body lg:table-cell">
                    {isNetGainCountry(row) ? 'Net gain' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </DataTableDisclosure>
    </>
  );
}
