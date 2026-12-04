'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { DataAttribution } from '@/components/DataAttribution';
import { MeasureToggle } from '@/components/MeasureToggle';
import { PlasticCredit } from '@/components/plastic-pollution/PlasticCredit';
import { RowDataTable } from '@/components/RowDataTable';
import { formatOneDecimal } from '@/lib/formatNumber';
import {
  buildOutlookSentence,
  buildStartingLeakageNote,
  deriveUseGrowth,
  metricTitle,
  outlookTableYears,
  PLASTIC_OUTLOOK_DEFAULT_METRIC,
  PLASTIC_OUTLOOK_METRICS,
  type PlasticOutlookMetric,
} from '@/lib/plasticOutlook';
import { buildPlasticOutlookOption } from '@/lib/plasticOutlookChartOption';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import type { PlasticOutlookData } from '@eco-metrics/shared';

interface PlasticOutlookSectionProps {
  data: PlasticPollutionPayload<PlasticOutlookData>;
}

/**
 * The outlook to 2060: three OECD scenarios for the selected metric (leaked to nature by
 * default), a table of every fifth year and two sentences from the payload. World only: the
 * region selectors of the other sections do not apply here.
 */
export function PlasticOutlookSection({
  data: { data, meta },
}: Readonly<PlasticOutlookSectionProps>) {
  const { startYear, endYear, scenarios } = data;
  const [metric, setMetric] = useState<PlasticOutlookMetric>(PLASTIC_OUTLOOK_DEFAULT_METRIC);
  const option = useMemo(() => buildPlasticOutlookOption(data, metric), [data, metric]);
  const years = useMemo(() => outlookTableYears(data), [data]);
  const growth = deriveUseGrowth(data);
  const startingNote = buildStartingLeakageNote(data);

  return (
    <>
      <p className="text-sm text-fg-secondary" data-testid="plastic-outlook-world-only">
        Three OECD scenarios for the world, from {startYear} to {endYear}, in millions of tonnes
        (Mt). The OECD publishes the policy scenarios for the world only, so the region selectors
        above do not apply here.
      </p>

      <div className="mt-4">
        <MeasureToggle
          legend="Metric"
          options={PLASTIC_OUTLOOK_METRICS.map(({ value, label }) => ({ value, label }))}
          value={metric}
          onChange={setMetric}
          compact
        />
      </div>

      <ChartPanel
        title={`${metricTitle(metric)}, ${startYear}–${endYear} (Mt)`}
        option={option}
        announcement={`Showing ${metricTitle(metric).toLowerCase()} in three scenarios`}
        deferred
      />

      <p className="mt-3 text-sm text-fg-body" data-testid="plastic-outlook-sentence">
        {buildOutlookSentence(data, metric)}
        {growth
          ? ` Plastics use in the Baseline grows from ${growth.from}\u00a0Mt in ${growth.startYear} to ${growth.to}\u00a0Mt in ${growth.endYear}, about ${growth.factor} times as much.`
          : null}
      </p>
      <p className="mt-2 text-sm text-fg-muted" data-testid="plastic-outlook-note">
        These are scenarios, not forecasts.
        {startingNote ? ` ${startingNote}` : null}
      </p>

      <DataAttribution testId="plastic-outlook-attribution" meta={meta} />
      <PlasticCredit
        origin={data.origin}
        dataset={data.dataset}
        meta={meta}
        testId="plastic-outlook-credit"
      />

      <RowDataTable
        caption={`${metricTitle(metric)} in three scenarios, ${startYear} and every fifth year to ${endYear}, in millions of tonnes`}
        entityName={`the outlook of ${metricTitle(metric).toLowerCase()}`}
        srLabel="outlook scenarios"
        rowHeaderLabel="Year"
        rowHeader={(year: number) => String(year)}
        rowKey={(year: number) => String(year)}
        rows={years}
        columns={scenarios.map((scenario) => ({
          header: `${scenario.name} (Mt)`,
          format: (year: number) => formatOneDecimal(scenario[metric][year - startYear]),
        }))}
      />
    </>
  );
}
