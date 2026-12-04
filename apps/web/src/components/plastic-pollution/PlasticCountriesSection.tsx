'use client';

import { useCallback, useMemo, useState } from 'react';

import { ChoroplethMap } from '@/components/charts/ChoroplethMap';
import { MapLegend } from '@/components/charts/MapLegend';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { DataAttribution } from '@/components/DataAttribution';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { MeasureToggle } from '@/components/MeasureToggle';
import { OriginCredit } from '@/components/OriginCredit';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import {
  defaultPlasticSort,
  deriveWorldNote,
  formatKgPerPerson,
  formatTonnes,
  PLASTIC_MAP_CLASS_LABELS,
  PLASTIC_MEASURE_LABELS,
  PLASTIC_MEASURE_OPTIONS,
  sortPlasticRows,
  type PlasticMapMeasure,
  type PlasticSort,
  type PlasticSortKey,
} from '@/lib/plasticCountries';
import { buildPlasticCountriesMapOption } from '@/lib/plasticCountriesMapOption';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import type { WorldRegion } from '@/lib/worldGeometry';
import type { PlasticCountriesData } from '@eco-metrics/shared';

interface PlasticCountriesSectionProps {
  data: PlasticPollutionPayload<PlasticCountriesData>;
}

const EMPTY_CELL = '—';

interface Column {
  key: Exclude<PlasticSortKey, 'name'>;
  name: string;
  unit: string;
}

const COLUMNS: readonly Column[] = [
  { key: 'total', name: 'Total', unit: 'pollution' },
  { key: 'perCapita', name: 'Per person', unit: 'kg of pollution' },
  { key: 'wastePerCapita', name: 'Waste per person', unit: 'kg of waste' },
];

/** Never selects a country: the map is a plain picture and the table carries every value. */
const IGNORE_CLICK = (): void => undefined;

/**
 * Plastic pollution by country in 2020 (Cottom et al.): the map in five fixed classes with a
 * Total / Per person toggle (per person by default), a text legend and a sortable ranking table
 * with every value as text. Component state only; no country is highlighted or selected.
 */
export function PlasticCountriesSection({
  data: { data, meta },
}: Readonly<PlasticCountriesSectionProps>) {
  const [measure, setMeasure] = useState<PlasticMapMeasure>('perCapita');
  const [sort, setSort] = useState<PlasticSort>(defaultPlasticSort('perCapita'));
  const rows = useMemo(() => sortPlasticRows(data.entities, sort), [data.entities, sort]);
  const note = deriveWorldNote(data);
  const buildOption = useCallback(
    (regions: readonly WorldRegion[]) => buildPlasticCountriesMapOption({ regions, data, measure }),
    [data, measure],
  );
  const classLabels = PLASTIC_MAP_CLASS_LABELS[measure];

  const changeMeasure = (next: PlasticMapMeasure): void => {
    setMeasure(next);
    // The table starts from the measure the map shows; the user can still sort it any way.
    setSort(defaultPlasticSort(next));
  };

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much plastic each country put into the environment in {data.year}, including plastic
        that is burned in the open (Cottom et al.). Totals show which countries pollute most; per
        person values show where waste is managed worst.
      </p>

      <div className="mt-4">
        <MeasureToggle
          legend="Measure"
          options={PLASTIC_MEASURE_OPTIONS}
          value={measure}
          onChange={changeMeasure}
        />
      </div>

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {`${PLASTIC_MEASURE_LABELS[measure]}, ${data.year}`}
      </h3>
      <RenderWhenVisible variant="map">
        <ChoroplethMap buildOption={buildOption} onRegionClick={IGNORE_CLICK} />
      </RenderWhenVisible>
      <MapLegend
        classLabels={classLabels}
        label={`Classes of ${PLASTIC_MEASURE_LABELS[measure].toLowerCase()}`}
      />
      <p role="status" className="sr-only">
        {`Showing ${PLASTIC_MEASURE_LABELS[measure].toLowerCase()}`}
      </p>

      {note ? (
        <p className="mt-4 text-sm text-fg-body" data-testid="plastic-countries-note">
          This estimate counts more than the OECD&rsquo;s leakage figure, because it includes
          plastic burned in the open: about {note.totalMt}&nbsp;Mt in {note.year}, of which about{' '}
          {note.burnedShare} was burned.
        </p>
      ) : null}

      <DataAttribution
        testId="plastic-countries-attribution"
        meta={meta}
        extra={
          <OriginCredit
            origin={data.origin}
            shownAbove={meta.source}
            testId="plastic-countries-credit"
          />
        }
      />

      <DataTableDisclosure srLabel="plastic pollution by country">
        <ScrollRegion
          label={`Plastic pollution by country, ${data.year}`}
          className="mt-2 max-h-96"
          testId="plastic-countries-region"
        >
          <table className="w-full min-w-72 border-separate border-spacing-0 text-sm tabular-nums">
            <caption className="px-3 py-2 text-left font-medium text-fg">
              {`Plastic pollution by country, ${data.year}. The rank follows the column the table is sorted by.`}
            </caption>
            <thead className="sticky top-0 z-10 bg-surface-card">
              <tr className="text-fg *:border-b *:border-line-strong">
                <th scope="col" className="w-10 px-3 py-2 text-right font-semibold">
                  <span aria-hidden="true" className="sm:hidden">
                    #
                  </span>
                  <span className="sr-only sm:not-sr-only">Rank</span>
                </th>
                <SortHeader
                  active={sort.key === 'name'}
                  order={sort.order}
                  firstOrder="ascending"
                  onSort={(order) => setSort({ key: 'name', order })}
                  className="px-3 py-1 text-left font-semibold"
                >
                  Country
                </SortHeader>
                {COLUMNS.map(({ key, name, unit }) => (
                  <SortHeader
                    key={key}
                    active={sort.key === key}
                    order={sort.order}
                    onSort={(order) => setSort({ key, order })}
                    className="px-3 py-1 text-right font-semibold"
                  >
                    <span className="flex flex-col items-end">
                      <span>{name}</span>
                      <span className="text-xs font-normal">{unit}</span>
                    </span>
                  </SortHeader>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code} className="*:border-b *:border-line-subtle last:*:border-b-0">
                  <td className="px-3 py-2 text-right text-fg-muted">{row.rank ?? EMPTY_CELL}</td>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-fg">
                    {row.name}
                  </th>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {row.total === null ? EMPTY_CELL : formatTonnes(row.total)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {row.perCapita === null ? EMPTY_CELL : formatKgPerPerson(row.perCapita)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {row.wastePerCapita === null
                      ? EMPTY_CELL
                      : formatKgPerPerson(row.wastePerCapita)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </DataTableDisclosure>
    </>
  );
}
