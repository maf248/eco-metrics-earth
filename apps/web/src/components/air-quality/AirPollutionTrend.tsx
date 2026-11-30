'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryExplorer } from '@/components/CountryExplorer';
import { MeasureToggle } from '@/components/MeasureToggle';
import { YearDataTable, type YearDataColumn } from '@/components/YearDataTable';
import {
  AIR_MEASURE_OPTIONS,
  findPlace,
  formatAirValue,
  lifeLostText,
  valueIn,
  type AirMeasure,
  type AirMeasureSeries,
  type AirPlace,
  type AirSeriesByMeasure,
} from '@/lib/airPollution';
import { buildAirPollutionTrendOption } from '@/lib/airPollutionTrendOption';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';

interface AirPollutionTrendProps {
  /** Anchor of the card, which the map links to. */
  id: string;
  seriesByMeasure: AirSeriesByMeasure;
  code: string;
  onCodeChange: (code: string) => void;
  /** Attribution of each measure, from the server. */
  attributions: Record<AirMeasure, ReactNode>;
}

const TITLES: Record<AirMeasure, string> = {
  pm25: 'fine particles in the air (PM2.5, µg/m³)',
  yearsLost: 'years of life lost to air pollution',
};

/** What air pollution costs the people of a place, in the latest year of the series. */
function costSentence(series: AirMeasureSeries, code: string): string | undefined {
  const place = findPlace(series, code);
  const years = valueIn(series, place, series.endYear);
  if (!place || years === null) {
    return undefined;
  }
  if (years === 0) {
    return `Human-made pollution in ${place.name} is already within the WHO guideline (${series.endYear}).`;
  }
  const who = code === WORLD_ENTITY_CODE ? 'People around the world' : `People in ${place.name}`;
  return `${who} lose about ${lifeLostText(years)} of life to air pollution (${series.endYear}).`;
}

interface TrendChartProps {
  place: AirPlace;
  series: AirMeasureSeries;
  attribution: ReactNode;
}

function TrendChart({ place, series, attribution }: TrendChartProps) {
  const world = findPlace(series, WORLD_ENTITY_CODE);
  const option = useMemo(
    () => buildAirPollutionTrendOption(place, world, series),
    [place, world, series],
  );
  const compared = world !== undefined && place.code !== WORLD_ENTITY_CODE;
  const title = `${place.name}: ${TITLES[series.measure]}`;
  const columns: YearDataColumn[] = [place, ...(compared ? [world] : [])].map(
    ({ name, values }) => ({
      header: name,
      values,
      format: (value) => formatAirValue(value, series.measure),
    }),
  );

  return (
    <>
      <ChartPanel
        title={title}
        option={option}
        deferred
        chartKey={`${series.measure}-${compared}`}
        announcement={`Showing ${title}`}
      />
      {attribution}
      <YearDataTable
        caption={`${title}, ${series.startYear}–${series.endYear}`}
        entityName={`${place.name} air pollution`}
        startYear={series.startYear}
        endYear={series.endYear}
        columns={columns}
      />
    </>
  );
}

/**
 * One place over time against the World, for either measure, with what it costs in years of life.
 * The selection belongs to the caller, which shares it with the map.
 */
export function AirPollutionTrend({
  id,
  seriesByMeasure,
  code,
  onCodeChange,
  attributions,
}: Readonly<AirPollutionTrendProps>) {
  const [measure, setMeasure] = useState<AirMeasure>('pm25');
  const series = seriesByMeasure[measure] ?? seriesByMeasure.pm25;
  const cost = seriesByMeasure.yearsLost && costSentence(seriesByMeasure.yearsLost, code);

  return (
    <div id={id} data-testid="air-pollution-trend" className="mt-8 scroll-mt-header">
      <CountryExplorer
        heading="Your country over time"
        entities={seriesByMeasure.pm25.places}
        code={code}
        onCodeChange={onCodeChange}
        controls={
          seriesByMeasure.yearsLost ? (
            <MeasureToggle
              legend="Measure"
              options={AIR_MEASURE_OPTIONS}
              value={measure}
              onChange={setMeasure}
              grid
            />
          ) : undefined
        }
      >
        {({ name }) => {
          const place = findPlace(series, code);
          return (
            <>
              {cost ? (
                <p data-testid="air-pollution-cost" className="mt-6 text-lg text-fg-body">
                  {cost}
                </p>
              ) : null}
              {place ? (
                <TrendChart place={place} series={series} attribution={attributions[measure]} />
              ) : (
                <p className="mt-6 text-fg-secondary">{`${name}: no data on ${TITLES[measure]}.`}</p>
              )}
            </>
          );
        }}
      </CountryExplorer>
    </div>
  );
}
