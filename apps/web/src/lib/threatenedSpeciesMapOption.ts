import type { EChartsCoreOption } from 'echarts/core';

import { escapeHtml } from '@/lib/escapeHtml';
import { formatWhole } from '@/lib/formatNumber';
import {
  readThreatened,
  THREATENED_CLASS_BREAKS,
  THREATENED_MEASURES,
  type ThreatenedMeasure,
} from '@/lib/threatenedSpecies';
import {
  WORLD_MAP_NAME,
  WORLD_MAP_NAME_PROPERTY,
  WORLD_MAP_SCALE_LIMIT,
  type WorldRegion,
} from '@/lib/worldGeometry';
import type { ThreatenedCountry } from '@eco-metrics/shared';

interface CountryItem {
  name: string;
  value: number;
  label: string;
  selected?: boolean;
}

interface NoDataItem {
  name: string;
  value: number;
  silent: true;
  emphasis: { disabled: true };
  tooltip: { show: false };
}

function measureLabel(measure: ThreatenedMeasure): string {
  return THREATENED_MEASURES.find(({ value }) => value === measure)?.label ?? measure;
}

/** Tooltip of a country: its name and the count of the shown measure. */
export function formatThreatenedTooltip(
  measure: ThreatenedMeasure,
  item: Pick<CountryItem, 'label' | 'value'>,
): string {
  return (
    `<strong>${escapeHtml(item.label)}</strong><br/>` +
    `${measureLabel(measure)}: ${formatWhole(item.value)} threatened species`
  );
}

function pieces(breaks: readonly number[]): { lt?: number; gte?: number }[] {
  return [
    { lt: breaks[0] },
    ...breaks.slice(1).map((upper, index) => ({ gte: breaks[index], lt: upper })),
    { gte: breaks[breaks.length - 1] },
  ];
}

interface ThreatenedMapInput {
  regions: readonly WorldRegion[];
  countries: readonly ThreatenedCountry[];
  measure: ThreatenedMeasure;
  year: number;
  /** Code of the selected country, or `null`. */
  selectedCode: string | null;
}

/**
 * World map of one threatened-species measure in five fixed classes. Pure and color-free: the
 * classes and the no-data fill come from the chart theme (ramp `heat`). Every region gets an
 * item; a region without a value (not reported, or a total with a missing group) is inert.
 */
export function buildThreatenedSpeciesMapOption({
  regions,
  countries,
  measure,
  year,
  selectedCode,
}: ThreatenedMapInput): EChartsCoreOption {
  const byCode = new Map(countries.map((country) => [country.code, country]));
  const label = measureLabel(measure);

  const items = regions.map(({ key, code }): CountryItem | NoDataItem => {
    const country = code ? byCode.get(code) : undefined;
    const value = country ? readThreatened(country, measure) : null;
    if (!code || !country || value === null) {
      return {
        name: key,
        value: Number.NaN,
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      };
    }
    return {
      name: code,
      value,
      label: country.name,
      // Always explicit: setOption merges, so an omitted flag would keep a previous selection.
      selected: code === selectedCode,
    };
  });

  return {
    aria: {
      enabled: true,
      label: {
        description: `World map of threatened species in ${year}: ${label.toLowerCase()}, in five classes. The ranking table below lists every country.`,
      },
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: (params: { data?: Partial<CountryItem> }): string => {
        const item = params.data;
        if (!item?.label || item.value === undefined) {
          return '';
        }
        return formatThreatenedTooltip(measure, { label: item.label, value: item.value });
      },
    },
    visualMap: { type: 'piecewise', show: false, pieces: pieces(THREATENED_CLASS_BREAKS[measure]) },
    series: [
      {
        type: 'map',
        map: WORLD_MAP_NAME,
        nameProperty: WORLD_MAP_NAME_PROPERTY,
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
