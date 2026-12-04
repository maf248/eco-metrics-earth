'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { DataAttribution } from '@/components/DataAttribution';
import { PlasticCredit } from '@/components/plastic-pollution/PlasticCredit';
import { RegionSelect } from '@/components/plastic-pollution/RegionSelect';
import { YearDataTable } from '@/components/YearDataTable';
import { formatOneDecimal } from '@/lib/formatNumber';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import { PLASTIC_FATE_LABELS, recycledShareAt, wasteTotalAt } from '@/lib/plasticWaste';
import { buildPlasticWasteOption } from '@/lib/plasticWasteChartOption';
import { PLASTIC_FATE_IDS, PLASTIC_WORLD_REGION_ID } from '@eco-metrics/shared';
import type { PlasticWasteData } from '@eco-metrics/shared';

interface PlasticWasteSectionProps {
  data: PlasticPollutionPayload<PlasticWasteData>;
}

/**
 * What happens to plastic waste: 100% stacked bars per year for the selected region (World by
 * default), with the region as component state only. The chart sits below the fold, so it
 * mounts when it scrolls into view; the table lists the four fates, the total and the recycled
 * share for the same region.
 */
export function PlasticWasteSection({ data: { data, meta } }: Readonly<PlasticWasteSectionProps>) {
  const { startYear, endYear, regions } = data;
  const [regionId, setRegionId] = useState(PLASTIC_WORLD_REGION_ID);
  const region = regions.find(({ id }) => id === regionId) ?? regions[0];
  const option = useMemo(() => buildPlasticWasteOption(region, data), [region, data]);
  const years = endYear - startYear + 1;
  const totals = useMemo(
    () => Array.from({ length: years }, (_, index) => wasteTotalAt(region, index)),
    [region, years],
  );
  const recycledShares = useMemo(
    () => Array.from({ length: years }, (_, index) => recycledShareAt(region, index)),
    [region, years],
  );

  return (
    <>
      <p className="text-sm text-fg-secondary">
        Where the plastic waste of {startYear} to {endYear} ends up: recycled, burned (incinerated),
        buried (landfilled), or mismanaged or littered (dumped, burned in the open or dropped as
        litter). Each bar is one year and adds up to 100%.
      </p>

      <div className="mt-4">
        <RegionSelect
          label="Region"
          hiddenLabel="for plastic waste"
          options={regions}
          value={region.id}
          onChange={setRegionId}
        />
      </div>

      <ChartPanel
        title={`${region.name}: what happens to plastic waste, ${startYear}–${endYear} (% of the waste)`}
        option={option}
        palette="plasticFates"
        kind="columns"
        deferred
      />

      <p className="mt-3 text-sm text-fg-muted" data-testid="plastic-waste-note">
        The OECD counts littered plastic together with mismanaged waste; it is not shown on its own.
        The world values are the sum of the{' '}
        {regions.filter(({ id }) => id !== PLASTIC_WORLD_REGION_ID).length} OECD regions.
      </p>

      <DataAttribution testId="plastic-waste-attribution" meta={meta} />
      <PlasticCredit
        origin={data.origin}
        dataset={data.dataset}
        meta={meta}
        testId="plastic-waste-credit"
      />

      <YearDataTable
        caption={`${region.name}: plastic waste by end-of-life fate, ${startYear}–${endYear}, in millions of tonnes`}
        entityName={`the plastic waste of ${region.name}`}
        srLabel="plastic waste by fate"
        startYear={startYear}
        endYear={endYear}
        wide
        columns={[
          ...PLASTIC_FATE_IDS.map((fate) => ({
            header: `${PLASTIC_FATE_LABELS[fate]} (Mt)`,
            values: region[fate],
            format: formatOneDecimal,
          })),
          { header: 'Total (Mt)', values: totals, format: formatOneDecimal },
          {
            header: 'Recycled share (%)',
            values: recycledShares,
            format: formatOneDecimal,
          },
        ]}
      />
    </>
  );
}
