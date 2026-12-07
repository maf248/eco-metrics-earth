import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import {
  COMPOSITION_UNIT_LABELS,
  compositionShares,
  compositionTotal,
  formatCompositionArea,
  formatCompositionShare,
  scaleHectares,
  type CompositionMeasure,
  type CompositionUnit,
} from '@/lib/forestComposition';
import { buildYearAxis } from '@/lib/yearAxis';
import type { ForestCompositionEntity } from '@eco-metrics/shared';

/** Series names in stacking order: the natural forest below, the planted forest on top. */
export const NATURAL_FOREST_LABEL = 'Naturally regenerating forest';
export const PLANTED_FOREST_LABEL = 'Planted forest';

const STACK = 'forest';
const NO_DATA = 'No data';
const AXIS_LEGEND_GAP = 17;
const LEGEND = wrappedLegend([NATURAL_FOREST_LABEL, PLANTED_FOREST_LABEL], (height) => ({
  grid: { bottom: height + AXIS_LEGEND_GAP },
}));

interface AxisTooltipParam {
  axisValueLabel: string;
  dataIndex: number;
}

/** Axis labels with the decimals the unit calls for, so adjacent ticks never read the same. */
function areaAxisFormatter(unit: CompositionUnit): (value: number) => string {
  const digits = unit === 'million' ? 1 : 0;
  const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits });
  return (value: number): string => formatter.format(value);
}

/**
 * Stacked area chart of one entity's forest over time, the naturally regenerating forest below
 * the planted forest, as an area (million or thousand hectares, from zero) or as the share of
 * the two (fixed 0 to 100). Color-free: both series are always emitted in this order, so each
 * keeps its palette slot; areas are opaque and a year without values is a `null` gap, never a
 * zero. The axis tooltip lists both categories, their total and the planted share.
 */
export function buildForestCompositionOption(
  entity: Pick<ForestCompositionEntity, 'name' | 'planted' | 'natural'>,
  measure: CompositionMeasure,
  range: { startYear: number; endYear: number },
  unit: CompositionUnit,
): EChartsCoreOption {
  const base = baseChartOption();
  const isShare = measure === 'share';
  const shares = compositionShares(entity);
  const natural = isShare ? shares.natural : scaleHectares(entity.natural, unit);
  const planted = isShare ? shares.planted : scaleHectares(entity.planted, unit);
  const unitLabel = isShare ? '% of the two categories' : COMPOSITION_UNIT_LABELS[unit];
  const { legend, reserved, media } = LEGEND;

  const tooltip = (params: AxisTooltipParam[]): string => {
    const index = params[0]?.dataIndex;
    if (index === undefined) {
      return '';
    }
    const total = compositionTotal(entity, index);
    if (total === null) {
      return [params[0].axisValueLabel, NO_DATA].join('<br/>');
    }
    const text = (hectares: number, share: number | null): string =>
      isShare && share !== null
        ? formatCompositionShare(share)
        : `${formatCompositionArea(hectares, unit)}\u00a0${COMPOSITION_UNIT_LABELS[unit]}`;
    return [
      params[0].axisValueLabel,
      `${PLANTED_FOREST_LABEL}: <strong>${text(entity.planted[index] as number, shares.planted[index])}</strong>`,
      `${NATURAL_FOREST_LABEL}: <strong>${text(entity.natural[index] as number, shares.natural[index])}</strong>`,
      `Total: <strong>${isShare ? '100.0%' : text(total, null)}</strong>`,
    ].join('<br/>');
  };

  return {
    ...base,
    // The generated description would print `null` as "NaN".
    aria: {
      enabled: true,
      label: {
        description:
          `${entity.name}: naturally regenerating and planted forest in ${unitLabel}, ` +
          `${range.startYear} to ${range.endYear}, stacked from zero. ` +
          'The data table below lists every year.',
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid },
    legend,
    media,
    tooltip: { ...baseTooltipOption(), formatter: tooltip },
    xAxis: buildYearAxis(range),
    yAxis: isShare
      ? {
          type: 'value',
          min: 0,
          max: 100,
          axisLabel: { hideOverlap: true, formatter: (value: number): string => `${value}%` },
        }
      : {
          type: 'value',
          min: 0,
          // Fits the data; `null` clears the share axis' 100, which `setOption` would otherwise keep.
          max: null,
          axisLabel: { hideOverlap: true, formatter: areaAxisFormatter(unit) },
        },
    series: [
      { name: NATURAL_FOREST_LABEL, values: natural },
      { name: PLANTED_FOREST_LABEL, values: planted },
    ].map(({ name, values }) => ({
      type: 'line',
      name,
      stack: STACK,
      symbol: 'none',
      connectNulls: false,
      lineStyle: { width: 0 },
      areaStyle: { opacity: 1 },
      emphasis: { disabled: true },
      data: values,
    })),
  };
}
