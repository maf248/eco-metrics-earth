'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { CountryCombobox, type CountryOption } from '@/components/CountryCombobox';
import { DataAttribution } from '@/components/DataAttribution';
import { OriginCredit } from '@/components/OriginCredit';
import { YearDataTable } from '@/components/YearDataTable';
import { buildMangroveChangeOption } from '@/lib/mangroveChangeChartOption';
import { buildMangroveExtentOption, MANGROVE_UNIT_LABEL } from '@/lib/mangroveExtentChartOption';
import {
  deriveRestorableFigures,
  formatSignedSquareKm,
  formatSquareKm,
  mangroveNetChange,
  signedLoss,
} from '@/lib/mangroves';
import type { ReforestationPayload } from '@/lib/reforestation';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { MangrovesData } from '@eco-metrics/shared';

interface MangrovesSectionProps {
  data: ReforestationPayload<MangrovesData>;
}

/**
 * Mangroves (Global Mangrove Watch, bundled): the extent of one entity (World by default) as a
 * line, its yearly gain and loss as diverging bars, the signed table, and the World restorable
 * area card, which stays World whatever the selection. Component state only.
 */
export function MangrovesSection({ data: { data, meta } }: Readonly<MangrovesSectionProps>) {
  const [code, setCode] = useState<string>(WORLD_ENTITY_CODE);
  const { startYear, endYear } = data;
  const options = useMemo<CountryOption[]>(
    () =>
      data.entities.map(({ code: entityCode, name, iso2 }) => ({ code: entityCode, name, iso2 })),
    [data.entities],
  );
  const entity = data.entities.find((candidate) => candidate.code === code) ?? data.entities[0];
  const range = useMemo(() => ({ startYear, endYear }), [startYear, endYear]);
  const extentOption = useMemo(() => buildMangroveExtentOption(entity, range), [entity, range]);
  const changeOption = useMemo(() => buildMangroveChangeOption(entity, range), [entity, range]);
  const restorable = deriveRestorableFigures(data.restoration);

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much mangrove forest there is and how much it gains and loses each year, in square
        kilometres, from {startYear} to {endYear}. The figures are classifications of satellite
        images, with their own accuracy, and the yearly gain and loss include noise from year to
        year. A year the source could not split into gain and loss has an em dash for both.
      </p>

      <div className="mt-4">
        <CountryCombobox
          label="Country or area for mangroves"
          options={options}
          value={entity.code}
          onChange={setCode}
        />
      </div>

      <ChartPanel
        title={`${entity.name}: mangrove extent (${MANGROVE_UNIT_LABEL})`}
        description="The vertical axis does not start at zero: the extent changes by a fraction of a percent in 40 years."
        option={extentOption}
        deferred
        announcement={`Showing the mangrove extent and its yearly gain and loss for ${entity.name}`}
      />
      <ChartPanel
        title={`${entity.name}: yearly mangrove gain and loss (${MANGROVE_UNIT_LABEL})`}
        description="Gain is drawn above zero and loss below it. The net change comes from the difference between years of the extent."
        option={changeOption}
        palette="gainLoss"
        kind="columns"
        deferred
      />

      <DataAttribution
        testId="mangroves-attribution"
        meta={meta}
        extra={
          <OriginCredit origin={data.origin} shownAbove={meta.source} testId="mangroves-origin" />
        }
      />

      <YearDataTable
        caption={`${entity.name}: mangrove extent, gain, loss and net change, ${startYear}–${endYear}, in square kilometres`}
        entityName={`${entity.name} mangroves`}
        srLabel="mangrove extent, gain and loss"
        startYear={startYear}
        endYear={endYear}
        wide
        columns={[
          { header: 'Extent (km²)', values: entity.extent, format: formatSquareKm },
          { header: 'Gain (km²)', values: entity.gain, format: formatSignedSquareKm },
          { header: 'Loss (km²)', values: signedLoss(entity.loss), format: formatSignedSquareKm },
          {
            header: 'Net change (km²)',
            values: mangroveNetChange(entity.extent),
            format: formatSignedSquareKm,
          },
        ]}
      />

      {restorable ? (
        <div
          data-testid="mangroves-restorable"
          className="mt-6 rounded-xl border border-line-strong bg-surface-raised p-4 text-sm text-fg-body"
        >
          <h3 className="mb-1 text-base font-semibold text-fg">World: restorable mangrove area</h3>
          <p>
            {restorable.hectares} of mangrove could be restored, {restorable.percent} of the
            mangrove area, with a restoration potential score of {restorable.score} out of 100 (
            {restorable.year}). This card is for the World whatever country is selected.
          </p>
        </div>
      ) : null}
    </>
  );
}
