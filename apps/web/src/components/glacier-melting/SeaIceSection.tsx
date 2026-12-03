'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { DataAttribution } from '@/components/DataAttribution';
import { MeasureToggle } from '@/components/MeasureToggle';
import { OriginCredit } from '@/components/OriginCredit';
import { RowDataTable } from '@/components/RowDataTable';
import { YearDataTable } from '@/components/YearDataTable';
import {
  SEA_ICE_EVERY_OTHER_DAY_UNTIL,
  completeYearNote,
  formatExtent,
  formatExtentDifference,
  hemisphereOf,
  latestDaySentence,
  recentDaysNewestFirst,
  recentDaysNote,
  recordSentence,
  SEA_ICE_HEMISPHERE_LABELS,
  seaIceAverageLabel,
  seaIceLineKey,
  septemberMeansForAnnualYears,
} from '@/lib/seaIce';
import { buildSeaIceDailyOption } from '@/lib/seaIceDailyChartOption';
import { buildSeaIceExtremesOption } from '@/lib/seaIceExtremesChartOption';
import { SEA_ICE_HEMISPHERE_IDS } from '@eco-metrics/shared';
import type { ApiResponseMeta, SeaIceData, SeaIceHemisphereId } from '@eco-metrics/shared';

interface SeaIceSectionProps {
  data: { data: SeaIceData; meta: ApiResponseMeta };
}

const HEMISPHERE_OPTIONS = SEA_ICE_HEMISPHERE_IDS.map((value) => ({
  value,
  label: SEA_ICE_HEMISPHERE_LABELS[value],
}));

/**
 * Sea ice in one hemisphere at a time: the daily overlay chart with its table of the most recent
 * days, and the lowest and highest extent of every complete year with its table. The hemisphere is
 * component state only (no URL, nothing fetched); both hemispheres arrived with the page. Both
 * charts sit below the fold, so they mount when they scroll into view, and they remount when the
 * hemisphere changes.
 */
export function SeaIceSection({ data: { data, meta } }: SeaIceSectionProps) {
  const [hemisphereId, setHemisphereId] = useState<SeaIceHemisphereId>('arctic');
  const hemisphere = hemisphereOf(data, hemisphereId);
  const label = SEA_ICE_HEMISPHERE_LABELS[hemisphereId];
  const { unit, origin, startYear, endYear } = data;
  const average = seaIceAverageLabel(data);
  const dailyOption = useMemo(
    () => buildSeaIceDailyOption(data, hemisphereId),
    [data, hemisphereId],
  );
  const extremesOption = useMemo(
    () => buildSeaIceExtremesOption(data, hemisphereId),
    [data, hemisphereId],
  );
  const rows = useMemo(() => recentDaysNewestFirst(hemisphere), [hemisphere]);
  const { annual } = hemisphere;

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much of the ocean is covered by sea ice, measured by satellite since {startYear} (every
        other day until {SEA_ICE_EVERY_OTHER_DAY_UNTIL}, daily since). The extent is the area of
        ocean with at least 15% ice, in {unit}. Each line is one year, laid over the same calendar
        days, so the latest year can be read against all the earlier ones.
      </p>

      <div className="mt-4">
        <MeasureToggle
          legend="Hemisphere"
          options={HEMISPHERE_OPTIONS}
          value={hemisphereId}
          onChange={setHemisphereId}
        />
      </div>

      <ChartPanel
        title={`${label} sea ice extent each day, ${startYear}–${endYear} (${unit})`}
        option={dailyOption}
        announcement={`Showing ${label} sea ice: the daily extent and the lowest and highest extent of each year`}
        deferred
        chartKey={`daily-${hemisphereId}`}
      />

      <p className="mt-3 text-sm text-fg-muted" data-testid="sea-ice-line-key">
        {seaIceLineKey(data, hemisphere)}
      </p>
      <p className="mt-2 text-sm text-fg-secondary" data-testid="sea-ice-latest">
        {latestDaySentence(data, hemisphere)}
      </p>
      <p className="mt-2 text-sm text-fg-secondary" data-testid="sea-ice-record">
        Lowest daily extent on record: {recordSentence(data, hemisphere)}.
      </p>

      <DataAttribution
        testId="sea-ice-attribution"
        meta={meta}
        extra={<OriginCredit origin={origin} testId="sea-ice-origin" shownAbove={meta.source} />}
      />
      {origin.citation ? (
        <p className="mt-2 text-sm text-fg-muted [overflow-wrap:anywhere]">
          Citation: {origin.citation}
        </p>
      ) : null}

      <RowDataTable
        caption={`${label} sea ice extent (${unit}), most recent days first`}
        entityName={`${label} daily sea ice extent`}
        srLabel={`${label} daily sea ice extent`}
        rowHeaderLabel="Date"
        rowHeader={(row) => row.date}
        rowKey={(row) => row.date}
        rows={rows}
        note={recentDaysNote()}
        columns={[
          { header: `Extent (${unit})`, format: (row) => formatExtent(row.extent) },
          { header: `${average} (${unit})`, format: (row) => formatExtent(row.climatology) },
          {
            header: `Difference (${unit})`,
            format: (row) => formatExtentDifference(row.extent - row.climatology),
          },
        ]}
      />

      <ChartPanel
        title={`${label} sea ice: lowest and highest extent of each year, ${annual.startYear}–${annual.endYear} (${unit})`}
        option={extremesOption}
        deferred
        chartKey={`extremes-${hemisphereId}`}
      />

      <p className="mt-3 text-sm text-fg-muted" data-testid="sea-ice-complete-year-note">
        {completeYearNote(data, hemisphere)}
      </p>

      <YearDataTable
        caption={`${label} sea ice: lowest and highest daily extent and September average of each complete year (${unit}), ${annual.startYear}–${annual.endYear}`}
        entityName={`${label} sea ice extremes`}
        srLabel={`${label} sea ice extremes`}
        startYear={annual.startYear}
        endYear={annual.endYear}
        columns={[
          { header: `Minimum (${unit})`, values: annual.minimum, format: formatExtent },
          { header: `Maximum (${unit})`, values: annual.maximum, format: formatExtent },
          {
            header: `September average (${unit})`,
            values: septemberMeansForAnnualYears(hemisphere),
            format: formatExtent,
          },
        ]}
        wide
      />
    </>
  );
}
