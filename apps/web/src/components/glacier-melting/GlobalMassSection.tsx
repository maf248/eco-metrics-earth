'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { DataAttribution } from '@/components/DataAttribution';
import { GlambieCredit } from '@/components/glacier-melting/GlambieCredit';
import { MeasureToggle } from '@/components/MeasureToggle';
import { YearDataTable } from '@/components/YearDataTable';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import { buildGlacierMassOption, type GlacierMassView } from '@/lib/glacierMassChartOption';
import {
  cumulativeSum,
  formatMetres,
  formatSignedGigatonnes,
  GLAMBIE_CONFIDENCE_PERCENT,
  GLAMBIE_UNCERTAINTY_LEVEL,
  seaLevelMillimetres,
  yearRange,
} from '@/lib/glacierMeltingKeyFigures';
import type { ApiResponseMeta, GlacierGlobalMassChangeData } from '@eco-metrics/shared';

interface GlobalMassSectionProps {
  data: { data: GlacierGlobalMassChangeData; meta: ApiResponseMeta };
}

const VIEW_OPTIONS: { value: GlacierMassView; label: string }[] = [
  { value: 'year', label: 'By year' },
  { value: 'cumulative', label: 'Cumulative' },
];

/**
 * The global glacier loss: bars by year or the running total as an area, with the view as
 * component state only (no URL, nothing fetched). The chart is the first of the page, so it is
 * not deferred, and it remounts when the view changes because bars and an area are different
 * series types. The table always shows both views: its cumulative columns answer the sea level
 * question.
 */
export function GlobalMassSection({ data: { data, meta } }: GlobalMassSectionProps) {
  const { startYear, endYear, gt, gtError, mwe, dataset } = data;
  const [view, setView] = useState<GlacierMassView>('year');
  const option = useMemo(() => buildGlacierMassOption(data, view), [data, view]);
  const cumulativeGt = useMemo(() => cumulativeSum(gt), [gt]);
  const cumulativeRise = useMemo(
    () => cumulativeGt.map((total) => -seaLevelMillimetres(total)),
    [cumulativeGt],
  );
  const period = yearRange(startYear, endYear);

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much ice the world&rsquo;s glaciers lose each year, in gigatonnes (one gigatonne is a
        billion tonnes). It counts every glacier outside the two ice sheets, with the estimates of
        many research teams and methods combined into one.
      </p>

      <div className="mt-4">
        <MeasureToggle legend="View" options={VIEW_OPTIONS} value={view} onChange={setView} />
      </div>

      <ChartPanel
        title={
          view === 'year'
            ? `World glaciers: mass change each year, ${period} (Gt)`
            : `World glaciers: total mass change since ${startYear} (Gt)`
        }
        option={option}
        announcement={
          view === 'year'
            ? 'Showing the mass change of each year'
            : 'Showing the total mass change, added up year by year'
        }
        kind={view === 'year' ? 'columns' : 'line'}
        chartKey={view}
      />

      <p className="mt-3 text-sm text-fg-muted" data-testid="glacier-uncertainty-note">
        Every year has an uncertainty, a {GLAMBIE_CONFIDENCE_PERCENT}% confidence interval: the true
        value is very likely within it. The uncertainty of a total is not the sum of the yearly
        uncertainties, so the cumulative columns show none.
      </p>

      <DataAttribution testId="glacier-global-attribution" meta={meta} />
      <GlambieCredit citation={dataset.citation} testId="glacier-global-credit" />

      <YearDataTable
        caption={`World glaciers: mass change by year with its uncertainty, and cumulative totals, ${period}`}
        entityName="the global glacier mass change"
        srLabel="global glacier mass change"
        startYear={startYear}
        endYear={endYear}
        wide
        columns={[
          { header: 'Mass change (Gt)', values: gt, format: formatSignedGigatonnes },
          {
            header: `± uncertainty (${GLAMBIE_UNCERTAINTY_LEVEL}, Gt)`,
            values: gtError,
            format: formatWhole,
          },
          { header: 'Thickness (m w.e.)', values: mwe, format: (value) => formatMetres(value, 3) },
          {
            header: 'Cumulative mass (Gt)',
            values: cumulativeGt,
            format: formatSignedGigatonnes,
          },
          {
            header: 'Cumulative sea level rise (mm)',
            values: cumulativeRise,
            format: formatOneDecimal,
          },
        ]}
      />
    </>
  );
}
