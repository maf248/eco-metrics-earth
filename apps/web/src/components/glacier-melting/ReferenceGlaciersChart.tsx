'use client';

import { useMemo } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { buildReferenceGlaciersOption } from '@/lib/referenceGlaciersChartOption';
import type { ReferenceGlaciersData } from '@eco-metrics/shared';

interface ReferenceGlaciersChartProps {
  data: ReferenceGlaciersData;
}

/**
 * The cumulative line and its title. A client component because the option carries formatter
 * functions, which cannot cross from a server component. It sits below the fold, so it mounts when
 * it scrolls into view.
 */
export function ReferenceGlaciersChart({ data }: ReferenceGlaciersChartProps) {
  const option = useMemo(() => buildReferenceGlaciersOption(data), [data]);

  return (
    <ChartPanel
      title={`Reference glaciers: cumulative mass balance since ${data.referenceYear} (m w.e.)`}
      option={option}
      announcement="Showing the cumulative mass balance of the reference glaciers"
      deferred
    />
  );
}
