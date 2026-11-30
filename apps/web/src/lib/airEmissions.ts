import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { peakOf, percentBelow } from '@/lib/airQualityFigures';
import { buildYearAxis } from '@/lib/yearAxis';
import { EU27_ENTITY_CODE } from '@eco-metrics/shared';
import type { AirEmissionsData, AirEmissionsEntity, AirPollutantId } from '@eco-metrics/shared';

/** Heading of the emissions section. */
export const AIR_EMISSIONS_TITLE = 'What worked';

/** What each pollutant is and where it mostly comes from, in plain words. */
export const POLLUTANT_NOTES: Record<AirPollutantId, string> = {
  so2: 'A gas mostly from burning coal and oil. It turns into fine particles and acid rain.',
  nox: 'Gases mostly from vehicles, power plants and factories. They turn into fine particles and smog.',
  bc: 'Soot from wood and coal stoves, diesel engines and open burning. It is itself a fine particle.',
  nh3: 'A gas mostly from manure and fertilizer. It reacts with other gases and turns into fine particles.',
};

/** Short names for the pollutant selector. */
export const POLLUTANT_LABELS: Record<AirPollutantId, string> = {
  so2: 'Sulfur dioxide',
  nox: 'Nitrogen oxides',
  bc: 'Soot',
  nh3: 'Ammonia',
};

export type EmissionsUnit = 'million tonnes' | 'thousand tonnes';

const THOUSAND = 1_000;

/** Million tonnes for a series that ever reaches one million, otherwise thousand tonnes. */
export function emissionsUnit(values: readonly (number | null)[]): EmissionsUnit {
  return values.some((value) => value !== null && value >= THOUSAND)
    ? 'million tonnes'
    : 'thousand tonnes';
}

/** Payload values (thousand tonnes) in the chosen unit. */
export function inUnit(values: readonly (number | null)[], unit: EmissionsUnit): (number | null)[] {
  return unit === 'million tonnes'
    ? values.map((value) => (value === null ? null : value / THOUSAND))
    : [...values];
}

const significantFormatter = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });

/** An amount at the precision of the payload: `141`, `73.5`, `0.21`. */
export function formatEmissions(value: number): string {
  return significantFormatter.format(value);
}

/** "World, 2022: 73.5 million tonnes, 48% below its peak of 141 million tonnes in 1979." */
export function emissionsSentence(
  { name, ...entity }: AirEmissionsEntity,
  pollutant: AirPollutantId,
  { startYear, endYear }: Pick<AirEmissionsData, 'startYear' | 'endYear'>,
): string {
  const values = entity[pollutant];
  const latest = values[endYear - startYear] ?? null;
  const peak = peakOf(values, startYear);
  if (latest === null || !peak || peak.value === 0) {
    return `${name}: no data for ${endYear}.`;
  }
  const unit = emissionsUnit(values);
  const amount = (value: number): string =>
    `${formatEmissions(unit === 'million tonnes' ? value / THOUSAND : value)} ${unit}`;
  const lead = `${name}, ${endYear}: ${amount(latest)}`;
  if (latest >= peak.value) {
    return `${lead}, the highest since ${startYear}.`;
  }
  const below = percentBelow(peak.value, latest);
  const change = below < 1 ? 'just below' : `${below}% below`;
  return `${lead}, ${change} its peak of ${amount(peak.value)} in ${peak.year}.`;
}

/** Entities the static sentence compares, with the name it uses for them. */
const CLEAN_AIR_ENTITIES = [
  { code: 'USA', name: 'the United States' },
  { code: EU27_ENTITY_CODE, name: 'the European Union' },
] as const;

/** The fall of sulfur dioxide since its peak in the places that limited it first. */
export function sulfurSentence({
  startYear,
  endYear,
  entities,
}: AirEmissionsData): string | undefined {
  const falls = CLEAN_AIR_ENTITIES.map(({ code, name }) => {
    const values = entities.find((entity) => entity.code === code)?.so2 ?? [];
    const latest = values[endYear - startYear] ?? null;
    const peak = peakOf(values, startYear);
    const percent = latest === null || !peak ? 0 : percentBelow(peak.value, latest);
    return percent > 0 && peak ? `${percent}% in ${name} since ${peak.year}` : undefined;
  }).filter((fall) => fall !== undefined);
  return falls.length < CLEAN_AIR_ENTITIES.length
    ? undefined
    : `Cleaning the air works: sulfur dioxide emissions have fallen ${falls.join(' and ')}, after both limited the sulfur in fuels and what power plants and factories can emit.`;
}

/** Line chart of one pollutant of one entity, from zero, in the unit the series calls for. */
export function buildAirEmissionsOption(
  entity: AirEmissionsEntity,
  pollutant: AirPollutantId,
  range: Pick<AirEmissionsData, 'startYear' | 'endYear'>,
): EChartsCoreOption {
  const unit = emissionsUnit(entity[pollutant]);
  return {
    ...baseChartOption(),
    legend: { show: false },
    aria: {
      enabled: true,
      label: {
        description:
          `${entity.name}: ${POLLUTANT_LABELS[pollutant].toLowerCase()} emissions in ${unit}, ` +
          `${range.startYear} to ${range.endYear}. The data table below lists every year.`,
      },
    },
    tooltip: {
      ...baseTooltipOption(),
      valueFormatter: (value: unknown): string =>
        typeof value === 'number' ? `${formatEmissions(value)} ${unit}` : 'No data',
    },
    xAxis: buildYearAxis(range),
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: { hideOverlap: true, formatter: formatEmissions },
    },
    series: [
      {
        type: 'line',
        name: entity.name,
        data: inUnit(entity[pollutant], unit),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      },
    ],
  };
}
