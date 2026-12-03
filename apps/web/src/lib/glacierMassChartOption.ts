import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import {
  cumulativeSum,
  formatMetres,
  formatSignedGigatonnes,
  GLAMBIE_UNCERTAINTY_LEVEL,
  seaLevelMillimetres,
} from '@/lib/glacierMeltingKeyFigures';
import { buildYearAxis } from '@/lib/yearAxis';
import type { GlacierGlobalMassChangeData } from '@eco-metrics/shared';

/** The two views of the global mass change chart. */
export type GlacierMassView = 'year' | 'cumulative';

interface TooltipParam {
  dataIndex: number;
}

/**
 * Sea level equivalent of ice lost, as a positive number of millimetres of rise: the ice lost is
 * negative mass, and the sea level it stands for rises.
 */
export function formatSeaLevelRise(gigatonnes: number): string {
  return formatOneDecimal(-seaLevelMillimetres(gigatonnes));
}

/**
 * The global glacier mass change, by year as bars downward from a zero baseline or as the running
 * sum drawn as an area. Pure and color-free (one palette color). The tooltip names the year, the
 * mass with its uncertainty and its confidence level (by year only: the uncertainty of a sum is
 * not the sum of the uncertainties), the thickness and the sea level rise it stands for.
 */
export function buildGlacierMassOption(
  data: GlacierGlobalMassChangeData,
  view: GlacierMassView,
): EChartsCoreOption {
  const { startYear, endYear, gt, gtError, mwe } = data;
  const base = baseChartOption();
  const cumulativeGt = cumulativeSum(gt);
  const cumulativeMwe = cumulativeSum(mwe);
  const byYear = view === 'year';
  const values = byYear ? gt : cumulativeGt;

  const description = byYear
    ? `Bars of the mass change of the world's glaciers in gigatonnes for each year from ${startYear} to ${endYear}${gt.every((value) => value <= 0) ? ', all below zero: every year lost ice' : ''}. The data table below lists every year.`
    : `Area of the total mass change of the world's glaciers in gigatonnes, added up year by year from ${startYear} to ${endYear}, ending at ${formatSignedGigatonnes(cumulativeGt[cumulativeGt.length - 1])} gigatonnes. The data table below lists every year.`;

  return {
    ...base,
    aria: { enabled: true, label: { description } },
    legend: { show: false },
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        const year = startYear + dataIndex;
        if (byYear) {
          return [
            String(year),
            `Mass change: ${formatSignedGigatonnes(gt[dataIndex])} Gt (± ${formatWhole(gtError[dataIndex])} Gt, ${GLAMBIE_UNCERTAINTY_LEVEL})`,
            `Thickness: ${formatMetres(mwe[dataIndex], 2)} m w.e.`,
            `Sea level: ${formatSeaLevelRise(gt[dataIndex])} mm of rise`,
          ].join('<br/>');
        }
        return [
          `${startYear} to ${year}`,
          `Total mass change: ${formatSignedGigatonnes(cumulativeGt[dataIndex])} Gt`,
          `Thickness: ${formatMetres(cumulativeMwe[dataIndex], 2)} m w.e.`,
          `Sea level: ${formatSeaLevelRise(cumulativeGt[dataIndex])} mm of rise`,
        ].join('<br/>');
      },
    },
    xAxis: {
      ...buildYearAxis({ startYear, endYear }),
      // Bars sit between the ticks, an area starts on the first one.
      boundaryGap: byYear,
      axisTick: {
        alignWithLabel: true,
        interval: (_index: number, year: string) => Number(year) % 5 === 0,
      },
      axisLabel: {
        hideOverlap: true,
        interval: (_index: number, year: string) => Number(year) % 5 === 0,
      },
    },
    yAxis: {
      type: 'value',
      // Bars and areas start at zero: the axis includes it and the losses hang below it.
      scale: false,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => formatSignedGigatonnes(value),
      },
    },
    series: [
      byYear
        ? { type: 'bar', name: 'Mass change', data: values, emphasis: { disabled: true } }
        : {
            type: 'line',
            name: 'Total mass change',
            data: values,
            showSymbol: false,
            lineStyle: { width: 2 },
            areaStyle: { opacity: 0.25 },
            emphasis: { focus: 'series' },
          },
    ],
  };
}
