'use client';

import { useId, useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryCombobox, type CountryOption } from '@/components/CountryCombobox';
import { DataAttribution } from '@/components/DataAttribution';
import { MeasureToggle } from '@/components/MeasureToggle';
import { OriginCredit } from '@/components/OriginCredit';
import { CitedCard } from '@/components/reforestation/CitedCard';
import { YearDataTable } from '@/components/YearDataTable';
import {
  COMPOSITION_MEASURE_OPTIONS,
  COMPOSITION_UNIT_LABELS,
  compositionShares,
  compositionTotal,
  compositionUnit,
  formatCompositionArea,
  type CompositionMeasure,
} from '@/lib/forestComposition';
import { buildForestCompositionOption } from '@/lib/forestCompositionChartOption';
import { formatOneDecimal } from '@/lib/formatNumber';
import type { ReforestationPayload } from '@/lib/reforestation';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { ForestCompositionData, PledgedPlantations } from '@eco-metrics/shared';

interface ForestCompositionSectionProps {
  data: ReforestationPayload<ForestCompositionData>;
  /** The cited Lewis et al. figure; absent when the restoration section is not shown. */
  plantations?: PledgedPlantations;
}

/**
 * Planted against naturally regenerating forest: a stacked area of one entity (World by
 * default) in hectares or as a share, its own country selector, the text equivalent and the
 * cited plantation figure. Component state only; nothing is fetched on interaction. The first
 * chart of the page, so it is not deferred.
 */
export function ForestCompositionSection({
  data: { data, meta },
  plantations,
}: Readonly<ForestCompositionSectionProps>) {
  const noteId = useId();
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const [measure, setMeasure] = useState<CompositionMeasure>('area');
  const options = useMemo<CountryOption[]>(
    () =>
      data.entities.map(({ code: entityCode, name, iso2 }) => ({ code: entityCode, name, iso2 })),
    [data.entities],
  );
  const entity = data.entities.find((candidate) => candidate.code === code) ?? data.entities[0];
  const unit = compositionUnit(entity);
  const { startYear, endYear } = data;
  const option = useMemo(
    () => buildForestCompositionOption(entity, measure, { startYear, endYear }, unit),
    [entity, measure, startYear, endYear, unit],
  );
  const quantity =
    measure === 'area'
      ? `forest area (${COMPOSITION_UNIT_LABELS[unit]})`
      : 'share of planted and naturally regenerating forest (%)';
  const shares = compositionShares(entity);
  const area = (value: number): string => formatCompositionArea(value, unit);
  const columns =
    measure === 'area'
      ? [
          {
            header: `Naturally regenerating (${COMPOSITION_UNIT_LABELS[unit]})`,
            values: entity.natural,
            format: area,
          },
          {
            header: `Planted (${COMPOSITION_UNIT_LABELS[unit]})`,
            values: entity.planted,
            format: area,
          },
          {
            header: `Total (${COMPOSITION_UNIT_LABELS[unit]})`,
            values: entity.planted.map((_, index) => compositionTotal(entity, index)),
            format: area,
          },
          { header: 'Planted share (%)', values: shares.planted, format: formatOneDecimal },
        ]
      : [
          {
            header: 'Naturally regenerating (%)',
            values: shares.natural,
            format: formatOneDecimal,
          },
          { header: 'Planted (%)', values: shares.planted, format: formatOneDecimal },
          {
            header: 'Total (%)',
            values: shares.planted.map((value) => (value === null ? null : 100)),
            format: formatOneDecimal,
          },
        ];

  return (
    <>
      <p className="text-sm text-fg-secondary" id={noteId}>
        How much forest regenerates naturally and how much is planted, in the World and in every
        country, from {startYear} to {endYear}. The share is of the two categories shown, which add
        up to 100%.
      </p>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <CountryCombobox
          label="Country or area for planted and natural forest"
          options={options}
          value={entity.code}
          onChange={setCode}
          describedBy={noteId}
        />
        <MeasureToggle
          legend="Planted and natural forest measure"
          options={COMPOSITION_MEASURE_OPTIONS}
          value={measure}
          onChange={setMeasure}
        />
      </div>

      <ChartPanel
        title={`${entity.name}: ${quantity}`}
        option={option}
        chartKey={`${measure}-${unit}`}
        announcement={`Showing ${quantity} for ${entity.name}`}
      />

      <DataAttribution
        testId="forest-composition-attribution"
        meta={meta}
        extra={
          <OriginCredit
            origin={data.origin}
            shownAbove={meta.source}
            testId="forest-composition-origin"
          />
        }
      />

      <YearDataTable
        caption={`${entity.name}: planted and naturally regenerating forest, ${startYear}–${endYear}`}
        entityName={entity.name}
        srLabel="planted and natural forest"
        startYear={startYear}
        endYear={endYear}
        columns={columns}
        wide
      />

      {plantations ? (
        <ul className="mt-6">
          <CitedCard
            testId="reforestation-lewis-card"
            title="Plantations in restoration pledges"
            origin={plantations.origin}
          >
            {Math.round(plantations.plantationShare * 100)}% of the area pledged for restoration is
            set to become commercial plantations. Natural forests would store about{' '}
            {plantations.naturalForestGigatonnesCarbon}&nbsp;GtC by {plantations.year}, against{' '}
            {plantations.pledgedMixGigatonnesCarbon}&nbsp;GtC for the pledged mix with plantations.
          </CitedCard>
        </ul>
      ) : null}
    </>
  );
}
