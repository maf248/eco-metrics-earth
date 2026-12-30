'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryCombobox } from '@/components/CountryCombobox';
import { RowDataTable } from '@/components/RowDataTable';
import { SegmentedText } from '@/components/SegmentedText';
import { areaScale } from '@/lib/burnedArea';
import { buildToDateOption, buildToDateSentence, WEEKS } from '@/lib/burnedAreaToDate';
import { formatWhole } from '@/lib/formatNumber';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { BurnedAreaToDateData } from '@eco-metrics/shared';

interface YearToDateExplorerProps {
  data: BurnedAreaToDateData;
  /** Rendered under the chart, from the server. */
  attribution: ReactNode;
}

const NEWEST_WEEK_FIRST = [...WEEKS].reverse();

const cell = (value: number | null): string | null => (value === null ? null : formatWhole(value));

/** The latest year week by week against earlier ones, for the World or one country. */
export function YearToDateExplorer({ data, attribution }: Readonly<YearToDateExplorerProps>) {
  const { year, previousYear, firstYear, lastWeek } = data;
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const entity = data.entities.find((candidate) => candidate.code === code) ?? data.entities[0];
  const { name, current, previous, low, high } = entity;
  const option = useMemo(() => buildToDateOption(data, entity), [data, entity]);
  const { unit } = areaScale([...high, ...current]);
  const sentence = buildToDateSentence(data, entity);
  const title = `${name}: area burned since the start of the year (${unit})`;

  return (
    <>
      <p className="mb-4 text-sm text-fg-secondary">
        Area burned since January 1, added up week by week. The shaded band goes from the lowest to
        the highest of the years {firstYear}–{previousYear}. The {year} data goes up to week{' '}
        {lastWeek}.
      </p>
      <CountryCombobox
        label="Country for the year so far"
        options={data.entities}
        value={code}
        onChange={setCode}
      />
      {sentence ? (
        <p data-testid="year-to-date-sentence" className="mt-6 text-lg text-fg-body">
          <SegmentedText segments={sentence} />
        </p>
      ) : null}
      <ChartPanel
        title={title}
        option={option}
        deferred
        chartKey={unit}
        announcement={`Showing ${title}`}
      />
      {attribution}
      <RowDataTable
        caption={`${name}: hectares burned since the start of the year, by week`}
        entityName={`${name} area burned by week`}
        srLabel="area burned by week"
        rowHeaderLabel="Week"
        rowHeader={String}
        rowKey={String}
        rows={NEWEST_WEEK_FIRST}
        columns={[
          { header: String(year), format: (week) => cell(current[week - 1]) },
          { header: String(previousYear), format: (week) => cell(previous[week - 1]) },
          { header: 'Lowest', format: (week) => cell(low[week - 1]) },
          { header: 'Highest', format: (week) => cell(high[week - 1]) },
        ]}
        note={`Lowest and highest of the years ${firstYear}–${previousYear}.`}
      />
    </>
  );
}
