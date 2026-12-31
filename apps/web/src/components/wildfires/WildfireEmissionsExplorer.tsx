'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryCombobox } from '@/components/CountryCombobox';
import { YearDataTable } from '@/components/YearDataTable';
import { buildWildfireBarsOption } from '@/lib/wildfireBarsOption';
import { formatMillionTonnes, toMillionTonnes } from '@/lib/wildfireEmissions';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { WildfireEmissionsData } from '@eco-metrics/shared';

interface WildfireEmissionsExplorerProps {
  data: WildfireEmissionsData;
  /** Rendered under the chart, from the server. */
  attribution: ReactNode;
}

const UNIT = 'million tonnes';

/** CO2 released by wildfires per complete year, for the World or one country. */
export function WildfireEmissionsExplorer({
  data,
  attribution,
}: Readonly<WildfireEmissionsExplorerProps>) {
  const { startYear, endYear, entities } = data;
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const { name, co2 } = entities.find((candidate) => candidate.code === code) ?? entities[0];
  const title = `${name}: CO2 released by wildfires each year (${UNIT})`;
  const option = useMemo(
    () =>
      buildWildfireBarsOption({
        startYear,
        endYear,
        values: co2.map((value) => (value === null ? null : toMillionTonnes(value))),
        unit: UNIT,
        name: `the CO2 released by wildfires in ${name}`,
        formatYear: (index) => `${formatMillionTonnes(co2[index] ?? 0)} ${UNIT} of CO2`,
      }),
    [startYear, endYear, name, co2],
  );

  return (
    <>
      <p className="mb-4 text-sm text-fg-secondary">
        CO2 that fires release as they burn. Plants that grow back later can offset part of these
        emissions.
      </p>
      <CountryCombobox
        label="Country for CO2 from wildfires"
        options={entities}
        value={code}
        onChange={setCode}
      />
      <ChartPanel
        title={title}
        option={option}
        kind="columns"
        deferred
        announcement={`Showing ${title}`}
      />
      {attribution}
      <YearDataTable
        caption={`${title}, ${startYear}–${endYear}`}
        entityName={`${name} CO2 from wildfires`}
        srLabel="CO2 from wildfires"
        startYear={startYear}
        endYear={endYear}
        columns={[{ header: 'CO2 (million tonnes)', values: co2, format: formatMillionTonnes }]}
      />
    </>
  );
}
