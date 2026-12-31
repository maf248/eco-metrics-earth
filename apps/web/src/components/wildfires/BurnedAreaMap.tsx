import { useCallback, useDeferredValue, useMemo, useState } from 'react';

import { ChoroplethMap } from '@/components/charts/ChoroplethMap';
import { MapLegend } from '@/components/charts/MapLegend';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { MeasureToggle } from '@/components/MeasureToggle';
import { BurnedAreaRankingTable } from '@/components/wildfires/BurnedAreaRankingTable';
import { YearSlider } from '@/components/YearSlider';
import {
  BURNED_CLASS_LABELS,
  BURNED_MEASURE_NOTES,
  BURNED_MEASURE_OPTIONS,
  burnedAreaMapTitle,
  burnedIn,
  burnedPlaceSentence,
  rankBurnedPlaces,
  type BurnedMeasure,
  type RankingOrder,
} from '@/lib/burnedArea';
import { buildBurnedAreaMapOption } from '@/lib/burnedAreaMapOption';
import { useYearPlayback } from '@/lib/useYearPlayback';
import type { WorldRegion } from '@/lib/worldGeometry';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { BurnedAreaData } from '@eco-metrics/shared';

const LEGEND_LABELS: Record<BurnedMeasure, string> = {
  share: 'Legend: share of land burned',
  area: 'Legend: hectares burned',
};

interface BurnedAreaMapProps {
  data: BurnedAreaData;
  measure: BurnedMeasure;
  onMeasureChange: (measure: BurnedMeasure) => void;
  /** Entity code of the selected place, World when none is. */
  code: string;
  onSelect: (code: string) => void;
}

/** Places compared in one year: the map with its year slider and legend, and the ranking. */
export function BurnedAreaMap({
  data,
  measure,
  onMeasureChange,
  code,
  onSelect,
}: Readonly<BurnedAreaMapProps>) {
  const { startYear, endYear } = data;
  const [year, setYear] = useState(endYear);
  const [order, setOrder] = useState<RankingOrder>('descending');
  const playback = useYearPlayback({
    min: startYear,
    max: endYear,
    value: year,
    onChange: setYear,
  });

  // The table (over 200 rows with flags) follows the slider at low priority, so dragging it
  // recolors the map first.
  const tableYear = useDeferredValue(year);
  const rows = useMemo(
    () => rankBurnedPlaces(data, measure, tableYear, order),
    [data, measure, tableYear, order],
  );
  const buildOption = useCallback(
    (regions: readonly WorldRegion[]) =>
      buildBurnedAreaMapOption({ regions, data, measure, year, selectedCode: code }),
    [data, measure, year, code],
  );

  const title = burnedAreaMapTitle(measure, year);
  const place =
    code === WORLD_ENTITY_CODE
      ? undefined
      : data.entities.find((candidate) => candidate.code === code);

  return (
    <>
      <h3 className="text-base font-semibold leading-snug text-fg sm:text-lg">{title}</h3>
      <p className="mt-1 text-sm text-fg-secondary">{BURNED_MEASURE_NOTES[measure]}</p>
      <div className="mt-3">
        <MeasureToggle
          legend="Measure"
          options={BURNED_MEASURE_OPTIONS}
          value={measure}
          onChange={onMeasureChange}
          grid
        />
      </div>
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
          <ChoroplethMap buildOption={buildOption} onRegionClick={onSelect} />
        </RenderWhenVisible>
      </div>
      <MapLegend classLabels={BURNED_CLASS_LABELS[measure]} label={LEGEND_LABELS[measure]} />
      <p data-testid="burned-area-selection" className="mt-4 text-center text-fg-body">
        {place
          ? burnedPlaceSentence(place.name, year, burnedIn(data, place, year))
          : 'Select a country on the map to see its values.'}
      </p>
      <p role="status" className="sr-only">
        {playback.playing ? '' : `Showing ${title}`}
      </p>
      <BurnedAreaRankingTable
        rows={rows}
        measure={measure}
        year={tableYear}
        order={order}
        onOrderChange={setOrder}
        selectedCode={code}
        onSelect={onSelect}
      />
    </>
  );
}
