import type { EChartsCoreOption } from 'echarts/core';

import { buildDailyOverlayOption } from '@/lib/dailyOverlayChartOption';
import {
  formatExtent,
  hemisphereOf,
  SEA_ICE_HEMISPHERE_LABELS,
  seaIceAverageLabel,
  seaIceHighlights,
  valuesOfYear,
} from '@/lib/seaIce';
import type { SeaIceData, SeaIceHemisphereId } from '@eco-metrics/shared';

/**
 * Overlay of every year of the daily sea ice extent on a calendar-day axis, as the ocean daily
 * chart does for temperature (see `buildDailyOverlayOption`): earlier years are muted and silent,
 * the latest year and the year of the record low are highlighted, and the 1981-2010 average is a
 * dashed curve. Unlike a temperature, an extent is a magnitude: the value axis starts at zero,
 * since a data-following axis would exaggerate the shrinkage. Muted lines connect over missing
 * days (the years the source measured every other day, the 1987-1988 gap), highlighted ones never
 * do. Pure and color-free.
 */
export function buildSeaIceDailyOption(
  data: SeaIceData,
  hemisphereId: SeaIceHemisphereId,
): EChartsCoreOption {
  const hemisphere = hemisphereOf(data, hemisphereId);
  const { unit, startYear, endYear } = data;
  const { years, climatology } = hemisphere;
  const { latest, record } = seaIceHighlights(data, hemisphere);
  const average = seaIceAverageLabel(data);
  const highlighted = [latest, ...(record ? [record] : [])];
  const highlightedSet = new Set(highlighted.map(({ year }) => year));

  return buildDailyOverlayOption({
    description:
      `Daily ${SEA_ICE_HEMISPHERE_LABELS[hemisphereId]} sea ice extent in ${unit}, one line per ` +
      `year from ${startYear} to ${endYear}, with the ${average} as a dashed line. ` +
      `${highlighted.map(({ name }) => name).join(' and ')} are highlighted. ` +
      'The data table below lists the most recent days.',
    highlighted: highlighted.map(({ year, name }) => ({
      name,
      values: valuesOfYear(hemisphere, year),
    })),
    average: { name: average, values: climatology },
    context: years.filter(({ year }) => !highlightedSet.has(year)),
    formatValue: (value) => `${formatExtent(value)} ${unit}`,
    valueAxis: { min: 0 },
    bridgeContextGaps: true,
  });
}
