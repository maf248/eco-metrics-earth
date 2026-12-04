'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { DataAttribution } from '@/components/DataAttribution';
import { FunnelStrip } from '@/components/plastic-pollution/FunnelStrip';
import { GarbagePatchCard } from '@/components/plastic-pollution/GarbagePatchCard';
import { PlasticCredit } from '@/components/plastic-pollution/PlasticCredit';
import { RegionSelect } from '@/components/plastic-pollution/RegionSelect';
import { YearDataTable } from '@/components/YearDataTable';
import { formatOneDecimal } from '@/lib/formatNumber';
import { buildFunnel, type FunnelWaste } from '@/lib/plasticLeakage';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import { buildPlasticStockOption } from '@/lib/plasticStockChartOption';
import { PLASTIC_WORLD_REGION_ID } from '@eco-metrics/shared';
import type { PlasticLeakageData } from '@eco-metrics/shared';

interface PlasticLeakageSectionProps {
  data: PlasticPollutionPayload<PlasticLeakageData>;
  /** The 2019 waste and mismanaged figures of the shown waste payload, for the first two steps. */
  waste?: FunnelWaste;
}

/**
 * Leakage into nature and the ocean: the funnel of one year, the accumulated stock over time and
 * the garbage patch card. The region (World by default) is this card's own state; the funnel,
 * the chart and the table follow it and the garbage patch card does not.
 */
export function PlasticLeakageSection({
  data: { data, meta },
  waste,
}: Readonly<PlasticLeakageSectionProps>) {
  const { startYear, endYear, regions } = data;
  const [regionId, setRegionId] = useState(PLASTIC_WORLD_REGION_ID);
  const region = regions.find(({ id }) => id === regionId) ?? regions[0];
  const funnel = useMemo(() => buildFunnel(data, waste, region.id), [data, waste, region.id]);
  const option = useMemo(() => buildPlasticStockOption(region, data), [region, data]);

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much plastic is leaked to nature, and how much ends up in rivers, lakes and the ocean.
        These are the OECD&rsquo;s modelled estimates, in millions of tonnes (Mt).
      </p>

      <div className="mt-4">
        <RegionSelect
          label="Region"
          hiddenLabel="for plastic leakage"
          options={regions}
          value={region.id}
          onChange={setRegionId}
        />
      </div>

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {`${region.name}: from plastic waste to plastic in the ocean, ${data.environment.year} (Mt)`}
      </h3>
      {funnel ? <FunnelStrip funnel={funnel} /> : null}
      {funnel?.withoutWaste ? (
        <p className="mt-2 text-sm text-fg-muted" data-testid="plastic-funnel-note">
          The waste steps are unavailable right now, so the strip starts at the larger pieces leaked
          to nature.
        </p>
      ) : null}
      {funnel && !funnel.withoutWaste ? (
        <p className="mt-2 text-sm text-fg-muted" data-testid="plastic-funnel-explainer">
          Not all mismanaged or littered waste is leaked to nature: the larger pieces in the third
          step are the part that is.
        </p>
      ) : null}

      <ChartPanel
        title={`${region.name}: plastic accumulated in rivers, lakes and the ocean, ${startYear}–${endYear} (Mt)`}
        option={option}
        deferred
      />

      <YearDataTable
        caption={`${region.name}: plastic leaked to water and accumulated, ${startYear}–${endYear}, in millions of tonnes`}
        entityName={`the plastic leakage of ${region.name}`}
        srLabel="plastic leakage and stock"
        startYear={startYear}
        endYear={endYear}
        wide
        columns={[
          {
            header: 'To rivers, lakes and the ocean (Mt)',
            values: region.toWater,
            format: formatOneDecimal,
          },
          { header: 'To the ocean (Mt)', values: region.toOcean, format: formatOneDecimal },
          {
            header: 'Stock in rivers and lakes (Mt)',
            values: region.riversStock,
            format: formatOneDecimal,
          },
          {
            header: 'Stock in the ocean (Mt)',
            values: region.oceanStock,
            format: formatOneDecimal,
          },
        ]}
      />

      <DataAttribution testId="plastic-leakage-attribution" meta={meta} />
      <PlasticCredit
        origin={data.origin}
        dataset={data.dataset}
        meta={meta}
        testId="plastic-leakage-credit"
      />

      <GarbagePatchCard patch={data.garbagePatch} meta={meta} />
    </>
  );
}
