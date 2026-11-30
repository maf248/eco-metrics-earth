'use client';

import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { AirRankingTable } from '@/components/air-quality/AirRankingTable';
import { ChoroplethMap } from '@/components/charts/ChoroplethMap';
import { MapLegend } from '@/components/charts/MapLegend';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { MeasureToggle } from '@/components/MeasureToggle';
import { SmoothAnchor } from '@/components/SmoothAnchor';
import { YearSlider } from '@/components/YearSlider';
import {
  AIR_CLASS_LABELS,
  AIR_MEASURE_NOTES,
  AIR_MEASURE_OPTIONS,
  AIR_POLLUTION_TITLE,
  findPlace,
  formatAirValue,
  guidelineMultiple,
  lifeLostText,
  rankPlaces,
  valueIn,
  type AirMeasure,
  type AirMeasureSeries,
  type AirSeriesByMeasure,
  type RankingOrder,
} from '@/lib/airPollution';
import { buildAirPollutionMapOption } from '@/lib/airPollutionMapOption';
import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { formatOneDecimal } from '@/lib/formatNumber';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import { useYearPlayback } from '@/lib/useYearPlayback';
import type { WorldRegion } from '@/lib/worldGeometry';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { Pm25ExposureData } from '@eco-metrics/shared';

const HEADING_ID = 'air-pollution-map-heading';

const LEGEND_LABELS: Record<AirMeasure, string> = {
  pm25: 'Legend: PM2.5 in µg/m³, micrograms per cubic meter of air',
  yearsLost: 'Legend: years of life lost to air pollution',
};

/** Title of the map (the skeleton in `CATEGORY_SKELETONS` draws a sample of it). */
function airPollutionMapSubtitle(measure: AirMeasure, year: number): string {
  return measure === 'pm25'
    ? `Fine particles in the air (PM2.5), ${year}`
    : `Years of life lost to air pollution, ${year}`;
}

/** What the map says about the selected place in the shown year. */
function placeSentence(series: AirMeasureSeries, code: string, year: number): string | undefined {
  const place = findPlace(series, code);
  if (!place) {
    return undefined;
  }
  const value = valueIn(series, place, year);
  const lead = `${place.name}, ${year}:`;
  if (value === null) {
    return `${lead} no data.`;
  }
  if (series.measure === 'pm25') {
    return `${lead} ${formatAirValue(value, 'pm25')}, ${guidelineMultiple(value)}.`;
  }
  return value === 0
    ? `${lead} no life lost to human-made pollution above the WHO guideline.`
    : `${lead} ${lifeLostText(value)} of life lost per person.`;
}

/** Share of the world at or above seven times the guideline in the shown year. */
function exposureSentence(
  exposure: Pm25ExposureData | undefined,
  year: number,
): string | undefined {
  const share = exposure?.aboveExtreme[year - exposure.startYear];
  return share === undefined
    ? undefined
    : `In ${year}, ${formatOneDecimal(share)}% of the world’s people breathed air with PM2.5 at least seven times the WHO guideline.`;
}

interface AirPollutionMapProps {
  /** One series per measure that has data; the first is shown by default. */
  seriesByMeasure: AirSeriesByMeasure;
  exposure?: Pm25ExposureData;
  /** Entity code of the selected place, World when none is. */
  code: string;
  onSelect: (code: string) => void;
  /** Attribution of each measure, from the server. */
  attributions: Record<AirMeasure, ReactNode>;
  /** Anchor of the card that shows the selected place over time. */
  trendId: string;
}

/**
 * Places compared in one year: the map, its year slider with playback, its legend and the ranked
 * table, for PM2.5 or the years of life lost. The selection belongs to the caller.
 */
export function AirPollutionMap({
  seriesByMeasure,
  exposure,
  code,
  onSelect,
  attributions,
  trendId,
}: Readonly<AirPollutionMapProps>) {
  const [measure, setMeasure] = useState<AirMeasure>('pm25');
  const [order, setOrder] = useState<RankingOrder>('descending');
  const series = seriesByMeasure[measure] ?? seriesByMeasure.pm25;
  const { startYear, endYear } = series;
  const [year, setYear] = useState(endYear);

  const playback = useYearPlayback({
    min: startYear,
    max: endYear,
    value: year,
    onChange: setYear,
  });

  // The table (over 200 rows with flags) follows the slider at low priority, so dragging it
  // recolors the map first.
  const tableYear = useDeferredValue(year);
  const rows = useMemo(() => rankPlaces(series, tableYear, order), [series, tableYear, order]);

  const changeMeasure = (next: AirMeasure): void => {
    playback.stop();
    const range = seriesByMeasure[next] ?? seriesByMeasure.pm25;
    setMeasure(next);
    setYear(Math.min(Math.max(year, range.startYear), range.endYear));
  };

  const buildOption = useCallback(
    (regions: readonly WorldRegion[]) =>
      buildAirPollutionMapOption({ regions, series, year, selectedCode: code }),
    [series, year, code],
  );

  const subtitle = airPollutionMapSubtitle(measure, year);
  const selected = code === WORLD_ENTITY_CODE ? undefined : placeSentence(series, code, year);
  const exposed = measure === 'pm25' ? exposureSentence(exposure, year) : undefined;

  return (
    <section
      aria-labelledby={HEADING_ID}
      data-testid="air-pollution-map"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        {AIR_POLLUTION_TITLE}
      </h2>
      <h3 className="text-base font-semibold leading-snug text-fg sm:text-lg">{subtitle}</h3>
      <p className="mt-1 text-sm text-fg-secondary">{AIR_MEASURE_NOTES[measure]}</p>
      {seriesByMeasure.yearsLost ? (
        <div className="mt-3">
          <MeasureToggle
            legend="Measure"
            options={AIR_MEASURE_OPTIONS}
            value={measure}
            onChange={changeMeasure}
            grid
          />
        </div>
      ) : null}
      <YearSlider
        min={startYear}
        max={endYear}
        value={year}
        onChange={(next) => {
          playback.stop();
          setYear(next);
        }}
        label="Year shown on the map and in the ranking"
        playback={{ playing: playback.playing, onToggle: playback.toggle }}
      />
      <div className="mt-2">
        <RenderWhenVisible variant="map">
          <ChoroplethMap buildOption={buildOption} onRegionClick={onSelect} ramp="guideline" />
        </RenderWhenVisible>
      </div>
      <MapLegend
        classLabels={AIR_CLASS_LABELS[measure]}
        label={LEGEND_LABELS[measure]}
        ramp="guideline"
      />
      <p data-testid="air-pollution-selection" className="mt-4 text-center text-fg-body">
        {selected ? (
          <>
            {selected}{' '}
            <SmoothAnchor href={`#${trendId}`} className={LINK_CLASS_NAME}>
              See it over time
            </SmoothAnchor>
          </>
        ) : (
          'Select a country on the map to see its value.'
        )}
      </p>
      {exposed ? (
        <p
          data-testid="air-pollution-exposure"
          className="mt-2 text-center text-sm text-fg-secondary"
        >
          {exposed}
        </p>
      ) : null}
      <p role="status" className="sr-only">
        {playback.playing ? '' : `Showing ${subtitle}`}
      </p>
      {attributions[measure]}
      <AirRankingTable
        rows={rows}
        measure={measure}
        year={tableYear}
        order={order}
        onOrderChange={setOrder}
        selectedCode={code}
        onSelect={onSelect}
      />
    </section>
  );
}
