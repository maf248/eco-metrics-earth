'use client';

import { useCallback, useState } from 'react';

import { CountryCombobox } from '@/components/CountryCombobox';
import { BurnedAreaBars } from '@/components/wildfires/BurnedAreaBars';
import { BurnedAreaMap } from '@/components/wildfires/BurnedAreaMap';
import type { BurnedMeasure } from '@/lib/burnedArea';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { BurnedAreaData } from '@eco-metrics/shared';

interface BurnedAreaExplorerProps {
  data: BurnedAreaData;
}

/**
 * The map, the ranking and the bars per year, which share the measure and the selected place:
 * choosing a place anywhere selects it everywhere, and choosing it again on the map or in the
 * ranking goes back to the World. Component state only: nothing is fetched on interaction.
 */
export function BurnedAreaExplorer({ data }: Readonly<BurnedAreaExplorerProps>) {
  const [measure, setMeasure] = useState<BurnedMeasure>('share');
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const toggle = useCallback((next: string) => {
    setCode((current) => (current === next ? WORLD_ENTITY_CODE : next));
  }, []);
  const entity = data.entities.find((candidate) => candidate.code === code) ?? data.entities[0];

  return (
    <>
      <BurnedAreaMap
        data={data}
        measure={measure}
        onMeasureChange={setMeasure}
        code={code}
        onSelect={toggle}
      />
      <div className="mt-8">
        <CountryCombobox
          label="Country for the area burned each year"
          options={data.entities}
          value={code}
          onChange={setCode}
        />
        <BurnedAreaBars data={data} entity={entity} measure={measure} />
      </div>
    </>
  );
}
