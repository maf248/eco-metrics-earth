'use client';

import { useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { CountryCombobox } from '@/components/CountryCombobox';
import type { CountryOption } from '@/components/CountryCombobox';
import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { CountryEntity } from '@eco-metrics/shared';

interface CountryExplorerProps<T extends CountryEntity> {
  heading: string;
  /** Text under the heading, above the controls. */
  intro?: ReactNode;
  entities: T[];
  /** Code of the selected entity, for a caller that owns the selection; its own state otherwise. */
  code?: string;
  /** Called with the chosen code; required with `code`. */
  onCodeChange?: (code: string) => void;
  /** Extra controls on the same row as the country selector (for example a measure toggle). */
  controls?: ReactNode;
  /** Renders the chart, attribution and table of the selected entity. */
  children: (entity: T) => ReactNode;
}

/**
 * Chart-scoped explorer shell: owns which entity is selected (World by default, unless the
 * caller controls it) and the card layout. Selection is component state only (no URL, history or
 * storage) and nothing is fetched on interaction: the whole dataset arrived
 * with the page. Everything with a chart or a table in it is supplied by the
 * caller.
 */
export function CountryExplorer<T extends CountryEntity>({
  heading,
  intro,
  entities,
  code: controlledCode,
  onCodeChange,
  controls,
  children,
}: CountryExplorerProps<T>) {
  const headingId = `${useId()}-heading`;
  const [ownCode, setOwnCode] = useState<string>(WORLD_ENTITY_CODE);
  const code = controlledCode ?? ownCode;

  const options = useMemo<CountryOption[]>(
    () => entities.map(({ code: entityCode, name, iso2 }) => ({ code: entityCode, name, iso2 })),
    [entities],
  );
  // `entities[0]` is safe: the payload guards (`isYearAlignedCountryData`) reject an empty list.
  const entity = entities.find((candidate) => candidate.code === code) ?? entities[0];

  return (
    <section aria-labelledby={headingId} className={CARD_CLASS_NAME}>
      <h2 id={headingId} className="mb-4 text-xl font-semibold text-fg">
        {heading}
      </h2>
      {intro}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <CountryCombobox
          label="Country"
          options={options}
          value={code}
          onChange={onCodeChange ?? setOwnCode}
        />
        {controls}
      </div>

      {children(entity)}
    </section>
  );
}
