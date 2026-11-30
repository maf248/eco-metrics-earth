'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryExplorer } from '@/components/CountryExplorer';
import { MeasureToggle } from '@/components/MeasureToggle';
import { YearDataTable } from '@/components/YearDataTable';
import {
  AIR_EMISSIONS_TITLE,
  buildAirEmissionsOption,
  emissionsSentence,
  emissionsUnit,
  formatEmissions,
  inUnit,
  POLLUTANT_LABELS,
  POLLUTANT_NOTES,
  sulfurSentence,
} from '@/lib/airEmissions';
import type { AirEmissionsData, AirEmissionsEntity, AirPollutantId } from '@eco-metrics/shared';

interface AirEmissionsSectionProps {
  data: AirEmissionsData;
  /** Rendered under the chart, from the server. */
  attribution: ReactNode;
}

interface EmissionsChartProps {
  entity: AirEmissionsEntity;
  pollutant: AirPollutantId;
  data: AirEmissionsData;
  attribution: ReactNode;
}

function EmissionsChart({ entity, pollutant, data, attribution }: EmissionsChartProps) {
  const option = useMemo(
    () => buildAirEmissionsOption(entity, pollutant, data),
    [entity, pollutant, data],
  );
  const unit = emissionsUnit(entity[pollutant]);
  const title = `${entity.name}: ${POLLUTANT_LABELS[pollutant].toLowerCase()} emissions (${unit} per year)`;

  return (
    <>
      <ChartPanel
        title={title}
        description={POLLUTANT_NOTES[pollutant]}
        option={option}
        deferred
        announcement={`Showing ${title}`}
      />
      <p data-testid="air-emissions-change" className="mt-2 text-fg-body">
        {emissionsSentence(entity, pollutant, data)}
      </p>
      {attribution}
      <YearDataTable
        caption={`${title}, ${data.startYear}–${data.endYear}`}
        entityName={`${entity.name} emissions`}
        startYear={data.startYear}
        endYear={data.endYear}
        columns={[
          {
            header: data.pollutants.find(({ id }) => id === pollutant)?.name ?? '',
            values: inUnit(entity[pollutant], unit),
            format: formatEmissions,
          },
        ]}
      />
    </>
  );
}

/** Emissions of four air pollutants since 1950, by country, with its own selection. */
export function AirEmissionsSection({ data, attribution }: Readonly<AirEmissionsSectionProps>) {
  const [pollutant, setPollutant] = useState<AirPollutantId>('so2');
  const sulfur = sulfurSentence(data);

  return (
    <div data-testid="air-emissions" className="mt-8">
      <CountryExplorer
        heading={AIR_EMISSIONS_TITLE}
        intro={sulfur ? <p className="mb-4 text-fg-body">{sulfur}</p> : undefined}
        entities={data.entities}
      >
        {(entity) => (
          <>
            <div className="mt-4">
              <MeasureToggle
                legend="Pollutant"
                options={data.pollutants.map(({ id }) => ({
                  value: id,
                  label: POLLUTANT_LABELS[id],
                }))}
                value={pollutant}
                onChange={setPollutant}
                grid
              />
            </div>
            <EmissionsChart
              entity={entity}
              pollutant={pollutant}
              data={data}
              attribution={attribution}
            />
          </>
        )}
      </CountryExplorer>
    </div>
  );
}
