import type { EChartsCoreOption } from 'echarts/core';

import {
  burnedClassPieces,
  burnedIn,
  formatBurnedShare,
  formatHectares,
  type BurnedMeasure,
  type BurnedYear,
} from '@/lib/burnedArea';
import { escapeHtml } from '@/lib/escapeHtml';
import {
  WORLD_MAP_NAME,
  WORLD_MAP_NAME_PROPERTY,
  WORLD_MAP_SCALE_LIMIT,
  type WorldRegion,
} from '@/lib/worldGeometry';
import type { BurnedAreaData } from '@eco-metrics/shared';

interface PlaceItem {
  name: string;
  value: number;
  label: string;
  burned: BurnedYear;
  selected: boolean;
}

interface NoDataItem {
  name: string;
  value: number;
  silent: true;
  emphasis: { disabled: true };
  tooltip: { show: false };
}

/** Tooltip of a place: both measures, whichever colors the map. */
export function formatBurnedMapTooltip(
  label: string,
  { area, share }: BurnedYear,
  year: number,
): string {
  return [
    `<strong>${escapeHtml(label)}</strong> · ${year}`,
    ...(share === null ? [] : [`${formatBurnedShare(share, area)} of its land`]),
    ...(area === null ? [] : [formatHectares(area)]),
  ].join('<br/>');
}

interface BurnedAreaMapInput {
  regions: readonly WorldRegion[];
  data: Pick<BurnedAreaData, 'startYear' | 'entities'>;
  measure: BurnedMeasure;
  year: number;
  /** Entity code of the selected place. */
  selectedCode: string;
}

/**
 * World map of one measure in `year`, in five fixed classes. Pure and color-free: the classes
 * and the no-data fill come from the chart theme (`heat` ramp). Every region gets an item, so a
 * region without a value is inert instead of ECharts' default.
 */
export function buildBurnedAreaMapOption({
  regions,
  data,
  measure,
  year,
  selectedCode,
}: BurnedAreaMapInput): EChartsCoreOption {
  const places = new Map(data.entities.map((entity) => [entity.code, entity]));
  const quantity = measure === 'share' ? 'share of land burned' : 'hectares burned';

  const items = regions.map(({ key, code }): PlaceItem | NoDataItem => {
    const place = code ? places.get(code) : undefined;
    const burned = place && burnedIn(data, place, year);
    const value = burned?.[measure] ?? null;
    if (!place || !burned || value === null) {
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
      burned,
      // Always explicit: setOption merges, so an omitted flag would keep a previous selection.
      selected: place.code === selectedCode,
    };
  });

  return {
    aria: {
      enabled: true,
      label: {
        description: `World map of the ${quantity} in ${year}. The data table below ranks every place.`,
      },
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: ({ data: item }: { data?: Partial<PlaceItem> }): string =>
        item?.label && item.burned ? formatBurnedMapTooltip(item.label, item.burned, year) : '',
    },
    visualMap: { type: 'piecewise', show: false, pieces: burnedClassPieces(measure) },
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
