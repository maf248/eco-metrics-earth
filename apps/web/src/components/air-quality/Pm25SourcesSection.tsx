'use client';

import { useMemo } from 'react';
import type { CSSProperties, ReactNode } from 'react';

import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { CountryExplorer } from '@/components/CountryExplorer';
import { RowDataTable } from '@/components/RowDataTable';
import { formatShare } from '@/lib/formatNumber';
import {
  buildPm25SourcesOption,
  PM25_SOURCES_TITLE,
  sortedSources,
  sourcesBarsHeight,
} from '@/lib/pm25Sources';
import type { Pm25SourcesData, Pm25SourcesEntity } from '@eco-metrics/shared';

interface Pm25SourcesSectionProps {
  data: Pm25SourcesData;
  /** Rendered under the chart, from the server. */
  attribution: ReactNode;
}

interface SourcesChartProps extends Pm25SourcesSectionProps {
  place: Pm25SourcesEntity;
}

function SourcesChart({ place, data, attribution }: SourcesChartProps) {
  const { year } = data;
  const rows = useMemo(() => sortedSources(place, data), [place, data]);
  const option = useMemo(
    () => buildPm25SourcesOption(rows, place.name, year),
    [rows, place.name, year],
  );
  const height = `${sourcesBarsHeight(rows.length)}px`;
  const title = `${place.name}: sources of fine particles (PM2.5), ${year}`;

  return (
    <>
      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">{title}</h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={rows.length}>
          <LazyBarEChart option={option} rows={rows.length} />
        </RenderWhenVisible>
      </div>
      <p role="status" className="sr-only">
        {`Showing ${title}`}
      </p>
      {attribution}
      <RowDataTable
        caption={title}
        entityName={`${place.name} sources`}
        srLabel="sources of fine particles"
        rowHeaderLabel="Source"
        rowHeader={({ name }) => name}
        rowKey={({ id }) => id}
        rows={rows}
        columns={[
          { header: 'Share', format: ({ share }) => `${formatShare(share)}%` },
          {
            header: 'What it includes',
            format: ({ description }) => description,
            kind: 'text',
          },
        ]}
      />
    </>
  );
}

/** Where the fine particles of a place come from, with its own selection. */
export function Pm25SourcesSection({ data, attribution }: Readonly<Pm25SourcesSectionProps>) {
  return (
    <div data-testid="pm25-sources" className="mt-8">
      <CountryExplorer heading={PM25_SOURCES_TITLE} entities={data.entities}>
        {(place) => <SourcesChart place={place} data={data} attribution={attribution} />}
      </CountryExplorer>
    </div>
  );
}
