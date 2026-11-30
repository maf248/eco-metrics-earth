'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { AirPollutionMap } from '@/components/air-quality/AirPollutionMap';
import { AirPollutionTrend } from '@/components/air-quality/AirPollutionTrend';
import { pm25Series, yearsLostSeries, type AirMeasure } from '@/lib/airPollution';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { LifeExpectancyData, Pm25Data, Pm25ExposureData } from '@eco-metrics/shared';

interface AirPollutionExplorerProps {
  pm25: Pm25Data;
  lifeExpectancy?: LifeExpectancyData;
  exposure?: Pm25ExposureData;
  /** Attribution of each measure under the map and under the country chart, from the server. */
  mapAttributions: Record<AirMeasure, ReactNode>;
  trendAttributions: Record<AirMeasure, ReactNode>;
}

const TREND_ID = 'air-pollution-over-time';

/**
 * The map and the country card, which share the selected place: choosing it on either one selects
 * it on the other, and choosing it again goes back to the World. Component state only.
 */
export function AirPollutionExplorer({
  pm25,
  lifeExpectancy,
  exposure,
  mapAttributions,
  trendAttributions,
}: Readonly<AirPollutionExplorerProps>) {
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const toggle = useCallback((next: string) => {
    setCode((current) => (current === next ? WORLD_ENTITY_CODE : next));
  }, []);

  const seriesByMeasure = useMemo(
    () => ({
      pm25: pm25Series(pm25),
      ...(lifeExpectancy ? { yearsLost: yearsLostSeries(lifeExpectancy) } : {}),
    }),
    [pm25, lifeExpectancy],
  );

  return (
    <>
      <AirPollutionMap
        seriesByMeasure={seriesByMeasure}
        exposure={exposure}
        code={code}
        onSelect={toggle}
        attributions={mapAttributions}
        trendId={TREND_ID}
      />
      <AirPollutionTrend
        id={TREND_ID}
        seriesByMeasure={seriesByMeasure}
        code={code}
        onCodeChange={setCode}
        attributions={trendAttributions}
      />
    </>
  );
}
