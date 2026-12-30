import type { EChartsCoreOption } from 'echarts/core';

import {
  baseChartOption,
  baseTooltipOption,
  UNIT_NAME_GRID_TOP,
  yAxisUnitName,
} from '@/components/charts/baseChartOption';
import { buildYearAxis } from '@/lib/yearAxis';

interface TooltipParam {
  dataIndex: number;
}

interface WildfireBarsInput {
  startYear: number;
  endYear: number;
  /** One value per year in the unit of the axis; `null` draws no bar. */
  values: readonly (number | null)[];
  /** Unit written over the axis. */
  unit: string;
  /** What the bars are, for the text alternative and the series name. */
  name: string;
  /** The value of a year as the tooltip prints it, unit included; not called for `null`. */
  formatYear: (index: number) => string;
}

/**
 * One bar per year from a zero baseline, for the area burned and the CO2 released. Pure and
 * color-free (one palette color). A missing year has no bar and reads "No data".
 */
export function buildWildfireBarsOption({
  startYear,
  endYear,
  values,
  unit,
  name,
  formatYear,
}: WildfireBarsInput): EChartsCoreOption {
  const base = baseChartOption();

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description: `Bars of ${name} for each year from ${startYear} to ${endYear}, in ${unit}. The data table below lists every year.`,
      },
    },
    grid: { ...(base.grid as object), top: UNIT_NAME_GRID_TOP },
    legend: { show: false },
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        const text = values[dataIndex] === null ? 'No data' : formatYear(dataIndex);
        return `${startYear + dataIndex}<br/><strong>${text}</strong>`;
      },
    },
    // Bars sit between the ticks.
    xAxis: { ...buildYearAxis({ startYear, endYear }, 5), boundaryGap: true },
    yAxis: { type: 'value', min: 0, ...yAxisUnitName(unit), axisLabel: { hideOverlap: true } },
    series: [{ type: 'bar', name, data: [...values], emphasis: { disabled: true } }],
  };
}
