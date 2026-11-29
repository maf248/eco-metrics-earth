'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { ChoroplethMap } from '@/components/charts/ChoroplethMap';
import { MapLegend } from '@/components/charts/MapLegend';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { ThreatenedRankingTable } from '@/components/endangered-species/ThreatenedRankingTable';
import { MeasureToggle } from '@/components/MeasureToggle';
import {
  DEFAULT_THREATENED_MEASURE,
  DEFAULT_THREATENED_SORT,
  rankThreatenedCountries,
  readThreatened,
  threatenedClassLabels,
  THREATENED_MEASURES,
  type ThreatenedMeasure,
  type ThreatenedSort,
} from '@/lib/threatenedSpecies';
import { buildThreatenedSpeciesMapOption } from '@/lib/threatenedSpeciesMapOption';
import type { WorldRegion } from '@/lib/worldGeometry';
import type { ThreatenedByCountryData } from '@eco-metrics/shared';

interface ThreatenedByCountrySectionProps {
  data: ThreatenedByCountryData;
  /** The "Data:" attribution with the World Bank, IUCN, UNEP-WCMC and FishBase credits. */
  attribution: ReactNode;
}

const NOTES = [
  'These are counts, not rates: a large or species-rich country has more threatened species, so the map does not rank countries as better or worse.',
  'Mammals exclude whales and porpoises. Fish counts come from FishBase.',
  'The World Bank publishes no world total for this year, so none is shown. The total of a country is the sum of its four groups and is shown only when all four are reported.',
] as const;

/**
 * The 2022 map of threatened species by country, with a measure toggle (the total by default),
 * its HTML legend and the ranking table, which shares the selected country with the map. A fixed
 * year, so a visible notice and no year slider. State lives here only (no URL).
 */
export function ThreatenedByCountrySection({ data, attribution }: ThreatenedByCountrySectionProps) {
  const [measure, setMeasure] = useState<ThreatenedMeasure>(DEFAULT_THREATENED_MEASURE);
  const [sort, setSort] = useState<ThreatenedSort>(DEFAULT_THREATENED_SORT);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const label = THREATENED_MEASURES.find(({ value }) => value === measure)?.label ?? '';

  const ranking = useMemo(() => rankThreatenedCountries(data, sort), [data, sort]);

  const changeMeasure = (next: ThreatenedMeasure): void => {
    setMeasure(next);
    setSort({ measure: next, order: 'descending' });
    const selected = data.countries.find(({ code }) => code === selectedCode);
    if (selected && readThreatened(selected, next) === null) {
      setSelectedCode(null);
    }
  };

  const toggle = useCallback((code: string) => {
    setSelectedCode((current) => (current === code ? null : code));
  }, []);

  const buildOption = useCallback(
    (regions: readonly WorldRegion[]) =>
      buildThreatenedSpeciesMapOption({
        regions,
        countries: data.countries,
        measure,
        year: data.year,
        selectedCode,
      }),
    [data, measure, selectedCode],
  );

  return (
    <>
      <p className="text-sm font-medium text-fg" data-testid="threatened-year-notice">
        {`Data for ${data.year}. The World Bank has country values for 2018 and 2022 only.`}
      </p>
      <div className="mt-3">
        <MeasureToggle
          legend="Measure shown on the map"
          options={THREATENED_MEASURES.map(({ value, label: optionLabel }) => ({
            value,
            label: optionLabel,
          }))}
          value={measure}
          onChange={changeMeasure}
          grid
        />
      </div>
      <h3 className="mt-4 text-base font-semibold leading-snug text-fg sm:text-lg">
        {`Threatened species by country in ${data.year}: ${label.toLowerCase()}`}
      </h3>
      <div className="mt-2">
        <RenderWhenVisible variant="map">
          <ChoroplethMap buildOption={buildOption} onRegionClick={toggle} />
        </RenderWhenVisible>
      </div>
      <MapLegend
        classLabels={threatenedClassLabels(measure)}
        label={`Legend: threatened species, ${label.toLowerCase()}`}
      />
      <p role="status" className="sr-only">
        {`Showing threatened species by country: ${label.toLowerCase()}`}
      </p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-fg-secondary">
        {NOTES.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      {attribution}
      <ThreatenedRankingTable
        rows={ranking}
        year={data.year}
        sort={sort}
        onSortChange={setSort}
        selectedCode={selectedCode}
        onSelect={toggle}
      />
    </>
  );
}
