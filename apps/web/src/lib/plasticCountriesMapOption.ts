import type { EChartsCoreOption } from 'echarts/core';

import { escapeHtml } from '@/lib/escapeHtml';
import {
  formatKgPerPerson,
  formatTonnes,
  PLASTIC_MAP_CLASS_BREAKS,
  PLASTIC_MEASURE_LABELS,
  type PlasticMapMeasure,
} from '@/lib/plasticCountries';
import {
  WORLD_MAP_NAME,
  WORLD_MAP_NAME_PROPERTY,
  WORLD_MAP_SCALE_LIMIT,
  type WorldRegion,
} from '@/lib/worldGeometry';
import type { PlasticCountriesData, PlasticCountryEntity } from '@eco-metrics/shared';

interface CountryItem {
  name: string;
  value: number;
  label: string;
  entity: PlasticCountryEntity;
  selected: false;
}

interface NoDataItem {
  name: string;
  value: number;
  silent: true;
  emphasis: { disabled: true };
  tooltip: { show: false };
}

/** The `visualMap` pieces of a measure's five fixed classes. */
export function plasticMapPieces(measure: PlasticMapMeasure): { lt?: number; gte?: number }[] {
  const breaks = PLASTIC_MAP_CLASS_BREAKS[measure];
  return [
    { lt: breaks[0] },
    ...breaks.slice(1).map((upper, index) => ({ gte: breaks[index], lt: upper })),
    { gte: breaks[breaks.length - 1] },
  ];
}

function line(label: string, value: number | null, format: (value: number) => string): string {
  return `${label}: ${value === null ? 'no data' : format(value)}`;
}

/** Tooltip of a country: its name, the year and the three values (a missing one says "no data"). */
export function formatPlasticMapTooltip(entity: PlasticCountryEntity, year: number): string {
  return [
    `<strong>${escapeHtml(entity.name)}</strong> · ${year}`,
    line('Pollution per person', entity.perCapita, (value) => `${formatKgPerPerson(value)} kg`),
    line('Total pollution', entity.total, formatTonnes),
    line('Waste per person', entity.wastePerCapita, (value) => `${formatKgPerPerson(value)} kg`),
  ].join('<br/>');
}

interface PlasticMapOptionInput {
  regions: readonly WorldRegion[];
  data: Pick<PlasticCountriesData, 'year' | 'entities'>;
  measure: PlasticMapMeasure;
}

/**
 * World map of the 2020 plastic pollution in the selected measure, five fixed classes. Pure and
 * color-free. Every region gets an item, so one without a value is inert; no country is ever
 * selected (a plain map: the ranking table carries every value).
 */
export function buildPlasticCountriesMapOption({
  regions,
  data,
  measure,
}: PlasticMapOptionInput): EChartsCoreOption {
  const entities = new Map(data.entities.map((entity) => [entity.code, entity]));

  const items = regions.map(({ key, code }): CountryItem | NoDataItem => {
    const entity = code ? entities.get(code) : undefined;
    const value = entity?.[measure] ?? null;
    if (!code || !entity || value === null) {
      return {
        name: key,
        value: Number.NaN,
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      };
    }
    return { name: code, value, label: entity.name, entity, selected: false };
  });

  return {
    aria: {
      enabled: true,
      label: {
        description: `World map of plastic pollution in ${data.year}: ${PLASTIC_MEASURE_LABELS[measure].toLowerCase()}, in five classes. The ranking table below lists every country.`,
      },
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: (params: { data?: Partial<CountryItem> }): string =>
        params.data?.entity ? formatPlasticMapTooltip(params.data.entity, data.year) : '',
    },
    visualMap: { type: 'piecewise', show: false, pieces: plasticMapPieces(measure) },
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
        selectedMode: false,
        data: items,
      },
    ],
  };
}
