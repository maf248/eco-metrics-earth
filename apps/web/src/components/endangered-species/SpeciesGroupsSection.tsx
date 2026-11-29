'use client';

import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { MeasureToggle } from '@/components/MeasureToggle';
import { RowDataTable } from '@/components/RowDataTable';
import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { formatWhole } from '@/lib/formatNumber';
import {
  ASTERISK_FOOTNOTE,
  buildGroupRows,
  formatPercentThreatened,
  groupLabel,
  PERCENT_NOTE,
  sortGroupRows,
  type GroupMeasure,
} from '@/lib/redListFigures';
import { buildSpeciesGroupBarOption, speciesGroupBarsHeight } from '@/lib/speciesGroupBarOption';
import type { RedListData } from '@eco-metrics/shared';

interface SpeciesGroupsSectionProps {
  data: RedListData;
  /** The "Data:" attribution with the IUCN credit, from the server. */
  attribution: ReactNode;
}

const SPECIES_GROUPS_HEADING_ID = 'species-groups-heading';

const MEASURE_OPTIONS: { value: GroupMeasure; label: string }[] = [
  { value: 'percent', label: '% threatened' },
  { value: 'extinct', label: 'Extinct species' },
];

const MEASURE_TITLES: Record<GroupMeasure, string> = {
  percent: 'Estimated share of threatened species, by group',
  extinct: 'Extinct species, by group',
};

/**
 * The eight taxonomic groups as sorted horizontal bars with a measure toggle, the note on how the
 * share is computed, a footnote for the groups with few species assessed, and the table of the
 * groups, which follows the sort. Component state only.
 */
export function SpeciesGroupsSection({ data, attribution }: SpeciesGroupsSectionProps) {
  const [measure, setMeasure] = useState<GroupMeasure>('percent');
  const rows = useMemo(() => buildGroupRows(data), [data]);
  const sorted = useMemo(() => sortGroupRows(rows, measure), [rows, measure]);
  const option = useMemo(() => buildSpeciesGroupBarOption(rows, measure), [rows, measure]);
  const height = `${speciesGroupBarsHeight(rows.length)}px`;

  return (
    <section
      aria-labelledby={SPECIES_GROUPS_HEADING_ID}
      data-testid="species-groups-section"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={SPECIES_GROUPS_HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        Species groups
      </h2>
      <MeasureToggle
        legend="Measure shown on the chart"
        options={MEASURE_OPTIONS}
        value={measure}
        onChange={setMeasure}
      />
      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {MEASURE_TITLES[measure]}
      </h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={rows.length}>
          <LazyBarEChart option={option} rows={rows.length} />
        </RenderWhenVisible>
      </div>
      <p role="status" className="sr-only">
        {`Showing ${MEASURE_TITLES[measure].toLowerCase()}, highest first`}
      </p>
      <p className="mt-2 text-sm text-fg-muted" data-testid="species-groups-methodology">
        {PERCENT_NOTE}
      </p>
      <p className="mt-2 text-sm text-fg-muted" data-testid="species-groups-footnote">
        {`* ${ASTERISK_FOOTNOTE}`}
      </p>
      {attribution}
      <RowDataTable
        caption="Assessed species by taxonomic group"
        entityName="species groups"
        srLabel="species groups"
        rowHeaderLabel="Group"
        rowHeader={groupLabel}
        rowKey={({ id }) => id}
        rows={sorted}
        columns={[
          { header: 'Assessed', format: ({ assessed }) => formatWhole(assessed) },
          { header: 'Threatened', format: ({ threatened }) => formatWhole(threatened) },
          { header: '% threatened', format: ({ percent }) => formatPercentThreatened(percent) },
          { header: 'Extinct', format: ({ extinct }) => formatWhole(extinct) },
          {
            header: 'Extinct in the wild',
            format: ({ extinctInTheWild }) => formatWhole(extinctInTheWild),
          },
          { header: 'Data deficient', format: ({ dataDeficient }) => formatWhole(dataDeficient) },
        ]}
      />
    </section>
  );
}
