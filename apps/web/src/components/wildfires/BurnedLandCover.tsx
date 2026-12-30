import { CHART_COLOR_TOKENS } from '@/components/charts/chartTokens';
import { YearDataTable } from '@/components/YearDataTable';
import { LAND_COVER_NAMES, latestLandCoverShares } from '@/lib/burnedLandCover';
import { formatWhole } from '@/lib/formatNumber';
import { BURNED_LAND_COVER_IDS } from '@eco-metrics/shared';
import type { BurnedLandCoverData } from '@eco-metrics/shared';

interface BurnedLandCoverProps {
  data: BurnedLandCoverData;
}

/**
 * What burns in the world, as one bar split by type of land with its names and percentages as
 * text. `other` (a fraction of 1%) counts in the total and is listed in the table.
 */
export function BurnedLandCover({ data }: Readonly<BurnedLandCoverProps>) {
  const latest = latestLandCoverShares(data);
  const shown = latest?.shares.filter(({ id }) => id !== 'other') ?? [];

  return (
    <>
      <p className="mb-4 text-sm text-fg-secondary">
        Savannas are grassy land with scattered trees. This section uses a different satellite
        measurement from the rest of the page, so its hectares are not comparable.
      </p>
      {latest ? (
        <>
          <h3 className="text-base font-semibold leading-snug text-fg sm:text-lg">
            World: burned area by type of land, {latest.year}
          </h3>
          <div
            aria-hidden="true"
            data-testid="land-cover-bar"
            className="mt-4 flex h-10 gap-0.5 overflow-hidden rounded-lg bg-well"
          >
            {shown.map(({ id, percent }, index) => (
              <span
                key={id}
                style={{ width: `${percent}%`, background: `var(--${CHART_COLOR_TOKENS[index]})` }}
              />
            ))}
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="land-cover-shares">
            {shown.map(({ id, name, percent }, index) => (
              <li key={id} className="flex items-center gap-2 text-fg-body">
                <span
                  aria-hidden="true"
                  className="block size-3.5 shrink-0 rounded-sm"
                  style={{ background: `var(--${CHART_COLOR_TOKENS[index]})` }}
                />
                <span>
                  <strong className="font-bold text-fg">{formatWhole(percent)}%</strong> {name}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <YearDataTable
        caption={`World: hectares burned by type of land, ${data.startYear}–${data.endYear}`}
        entityName="burned area by type of land"
        srLabel="burned area by type of land"
        startYear={data.startYear}
        endYear={data.endYear}
        columns={BURNED_LAND_COVER_IDS.map((id) => ({
          header: LAND_COVER_NAMES[id],
          values: data.world[id],
          format: formatWhole,
        }))}
        wide
      />
    </>
  );
}
