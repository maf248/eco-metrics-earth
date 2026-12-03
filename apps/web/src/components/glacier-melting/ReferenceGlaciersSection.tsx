import { DataAttribution } from '@/components/DataAttribution';
import { ReferenceGlaciersChart } from '@/components/glacier-melting/ReferenceGlaciersChart';
import { OriginCredit } from '@/components/OriginCredit';
import { YearDataTable } from '@/components/YearDataTable';
import { formatSignedWhole, formatWhole } from '@/lib/formatNumber';
import {
  deriveReferenceGlacierFigure,
  formatMetres,
  iceMetresFromWater,
  yearRange,
} from '@/lib/glacierMeltingKeyFigures';
import { toMetres } from '@/lib/referenceGlaciersChartOption';
import { ICE_TO_WATER_RATIO } from '@eco-metrics/shared';
import type { ApiResponseMeta, ReferenceGlaciersData } from '@eco-metrics/shared';

interface ReferenceGlaciersSectionProps {
  data: { data: ReferenceGlaciersData; meta: ApiResponseMeta };
}

/**
 * The long record of the WGMS reference glaciers: the cumulative change since 1970 as a chart, the
 * conversion from water equivalent to ice, why the record starts in 1970 and how it is averaged,
 * and a table of every year. Every number comes from the payload.
 */
export function ReferenceGlaciersSection({ data: { data, meta } }: ReferenceGlaciersSectionProps) {
  const { startYear, endYear, referenceYear, count, annual, cumulative, origin } = data;
  const figure = deriveReferenceGlacierFigure(data);
  const period = yearRange(referenceYear, endYear);

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much ice a group of reference glaciers has lost in total since {referenceYear}, in
        metres of water equivalent (m&nbsp;w.e.): the thickness of the layer of water the lost ice
        would make.{' '}
        {figure
          ? `${formatWhole(figure.waterMetres)} m of water equivalent is about ${formatWhole(figure.iceMetres)} m of ice, because ice is ${ICE_TO_WATER_RATIO} times as dense as water.`
          : null}
      </p>
      <p className="mt-2 text-sm text-fg-secondary" data-testid="reference-glaciers-caveat">
        The record starts in {startYear} because earlier years rest on few glaciers: there are{' '}
        {formatWhole(count[0])} reference glaciers in {startYear} and{' '}
        {formatWhole(count[count.length - 1])} in {endYear}, so the early years are less
        representative. WGMS averages the glaciers of each of the 19 mountain regions first and then
        the regions, so well-observed regions do not dominate and each region counts equally.
      </p>

      <ReferenceGlaciersChart data={data} />

      <DataAttribution
        testId="reference-glaciers-attribution"
        meta={meta}
        extra={
          <OriginCredit
            origin={origin}
            testId="reference-glaciers-origin"
            shownAbove={meta.source}
          />
        }
      />
      {origin.citation ? (
        <p className="mt-2 text-sm text-fg-muted [overflow-wrap:anywhere]">
          Citation: {origin.citation}
        </p>
      ) : null}

      <YearDataTable
        caption={`Reference glaciers: annual and cumulative mass balance, ${period}; the cumulative values add the annual ones from ${referenceYear + 1}`}
        entityName="the reference glaciers"
        srLabel="reference glaciers"
        startYear={startYear}
        endYear={endYear}
        wide
        columns={[
          { header: 'Annual (mm w.e.)', values: annual, format: formatSignedWhole },
          {
            header: 'Cumulative (m w.e.)',
            values: cumulative,
            format: (value) => formatMetres(toMetres(value), 2),
          },
          {
            header: 'Cumulative ice thickness (m)',
            values: cumulative,
            format: (value) => formatMetres(iceMetresFromWater(toMetres(value)), 1),
          },
          { header: 'Glaciers', values: count, format: formatWhole },
        ]}
      />
    </>
  );
}
