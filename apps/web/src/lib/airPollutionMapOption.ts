import type { EChartsCoreOption } from 'echarts/core';

import {
  airClassPieces,
  formatAirValue,
  guidelineMultiple,
  lifeLostText,
  valueIn,
  type AirMeasure,
  type AirMeasureSeries,
} from '@/lib/airPollution';
import { escapeHtml } from '@/lib/escapeHtml';
import {
  WORLD_MAP_NAME,
  WORLD_MAP_NAME_PROPERTY,
  WORLD_MAP_SCALE_LIMIT,
  type WorldRegion,
} from '@/lib/worldGeometry';

interface PlaceItem {
  name: string;
  value: number;
  label: string;
  selected: boolean;
}

interface NoDataItem {
  name: string;
  value: number;
  silent: true;
  emphasis: { disabled: true };
  tooltip: { show: false };
}

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Tooltip of a place: what the value means first, then the value. */
export function formatAirMapTooltip(
  { label, value }: Pick<PlaceItem, 'label' | 'value'>,
  measure: AirMeasure,
  year: number,
): string {
  const lines =
    measure === 'pm25'
      ? [capitalize(guidelineMultiple(value)), formatAirValue(value, measure)]
      : [value === 0 ? 'No life lost' : `${capitalize(lifeLostText(value))} of life lost`];
  return [`<strong>${escapeHtml(label)}</strong> · ${year}`, ...lines].join('<br/>');
}

const DESCRIPTIONS: Record<AirMeasure, string> = {
  pm25: 'fine particles in the air (PM2.5) in {year}, in micrograms per cubic meter',
  yearsLost: 'years of life lost to air pollution in {year}',
};

interface AirPollutionMapInput {
  regions: readonly WorldRegion[];
  series: AirMeasureSeries;
  year: number;
  /** Entity code of the selected place. */
  selectedCode: string;
}

/**
 * World map of one measure in `year`, in six classes. Pure and color-free: the classes and the
 * no-data fill come from the chart theme (`guideline` ramp). Every region gets an item, so a
 * region without a value is inert instead of ECharts' default.
 */
export function buildAirPollutionMapOption({
  regions,
  series,
  year,
  selectedCode,
}: AirPollutionMapInput): EChartsCoreOption {
  const { measure } = series;
  const places = new Map(series.places.map((place) => [place.code, place]));

  const items = regions.map(({ key, code }): PlaceItem | NoDataItem => {
    const place = code ? places.get(code) : undefined;
    const value = valueIn(series, place, year);
    if (!place || value === null) {
      return {
        name: key,
        value: Number.NaN,
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      };
    }
    return {
      name: place.code,
      value,
      label: place.name,
      // Always explicit: setOption merges, so an omitted flag would keep a previous selection.
      selected: place.code === selectedCode,
    };
  });

  return {
    aria: {
      enabled: true,
      label: {
        description: `World map of ${DESCRIPTIONS[measure].replace('{year}', String(year))}. The data table below ranks every place.`,
      },
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: ({ data }: { data?: Partial<PlaceItem> }): string =>
        data?.label && data.value !== undefined
          ? formatAirMapTooltip({ label: data.label, value: data.value }, measure, year)
          : '',
    },
    visualMap: { type: 'piecewise', show: false, pieces: airClassPieces(measure) },
    series: [
      {
        type: 'map',
        map: WORLD_MAP_NAME,
        nameProperty: WORLD_MAP_NAME_PROPERTY,
        // ECharts stretches the map to a box with all four sides set: the container keeps the
        // map's own aspect ratio (ChartSkeleton's `map` variant).
        aspectScale: 1,
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        showLegendSymbol: false,
        roam: true,
        scaleLimit: WORLD_MAP_SCALE_LIMIT,
        selectedMode: 'single',
        data: items,
      },
    ],
  };
}
