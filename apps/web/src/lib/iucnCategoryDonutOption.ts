import type { EChartsCoreOption } from 'echarts/core';

import { escapeHtml } from '@/lib/escapeHtml';
import { formatWhole } from '@/lib/formatNumber';
import { assessedOf, formatCategoryShare, IUCN_CATEGORY_NAMES } from '@/lib/redListFigures';
import { IUCN_CATEGORY_CODES } from '@eco-metrics/shared';
import type { IucnCategoryCounts } from '@eco-metrics/shared';

/**
 * Smallest angle, in degrees, of a slice: extinct in the wild is 0.05% of the species, which
 * would be invisible and unhoverable. The legend table and the tooltip carry the exact values.
 */
export const DONUT_MIN_ANGLE = 4;

interface DonutItem {
  name: string;
  value: number;
  share: string;
}

/**
 * Donut of the eight Red List categories in their fixed order. Color-free: the slices take the
 * `iucnCategory` palette of the chart theme by position, so all eight items are always present
 * and a category keeps its color. No legend (the always-visible table beside it is the legend
 * and the text equivalent) and no labels.
 */
export function buildIucnCategoryDonutOption(counts: IucnCategoryCounts): EChartsCoreOption {
  const assessed = assessedOf(counts);
  const data: DonutItem[] = IUCN_CATEGORY_CODES.map((code) => ({
    name: IUCN_CATEGORY_NAMES[code],
    value: counts[code],
    share: formatCategoryShare(counts[code], assessed),
  }));
  const summary = data
    .map(({ name, value, share }) => `${name} ${formatWhole(value)} (${share})`)
    .join('; ');

  return {
    aria: {
      enabled: true,
      label: {
        description: `Donut of the ${formatWhole(assessed)} species assessed by the IUCN, by Red List category. ${summary}. The table next to it lists every category.`,
      },
    },
    legend: { show: false },
    tooltip: {
      confine: true,
      trigger: 'item',
      formatter: (params: unknown): string => {
        const { data: item } = params as { data: DonutItem };
        return `${escapeHtml(item.name)}: <strong>${formatWhole(item.value)}</strong> species (${item.share})`;
      },
    },
    series: [
      {
        type: 'pie',
        radius: ['52%', '92%'],
        center: ['50%', '50%'],
        minAngle: DONUT_MIN_ANGLE,
        padAngle: 1.5,
        label: { show: false },
        labelLine: { show: false },
        emphasis: { focus: 'self' },
        data,
      },
    ],
  };
}
