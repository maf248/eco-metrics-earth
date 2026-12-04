import { OriginCredit } from '@/components/OriginCredit';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import type { ApiResponseMeta, PlasticGarbagePatch } from '@eco-metrics/shared';

interface GarbagePatchCardProps {
  patch: PlasticGarbagePatch;
  meta: ApiResponseMeta;
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** The Great Pacific Garbage Patch: a fact card of cited figures, not tied to the region selector. */
export function GarbagePatchCard({ patch, meta }: Readonly<GarbagePatchCardProps>) {
  const [low, high] = patch.rangeTonnes;
  const millionKm2 = patch.areaKm2 / 1_000_000;

  return (
    <div
      className="mt-6 rounded-lg border border-line-strong bg-surface-raised p-4"
      data-testid="plastic-garbage-patch"
    >
      <h3 className="text-base font-semibold text-fg sm:text-lg">
        The Great Pacific Garbage Patch
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fg-body">
        <li>
          About {formatWhole(patch.massTonnes)}&nbsp;tonnes of plastic float in the patch, a lower
          bound (range {formatWhole(low)} to {formatWhole(high)}), over{' '}
          {formatOneDecimal(millionKm2)}&nbsp;million km².
        </li>
        <li>At least {percent(patch.fishingNetShare)} of the mass is fishing nets.</li>
        <li>
          Microplastics are {percent(patch.microplasticPieceShare)} of the pieces but{' '}
          {percent(patch.microplasticMassShare)} of the mass.
        </li>
      </ul>
      <p className="mt-2 text-sm text-fg-muted" data-testid="plastic-garbage-patch-credit">
        Surveys of {patch.years[0]} to {patch.years[1]}.{' '}
        <OriginCredit origin={patch.origin} shownAbove={meta.source} />
      </p>
    </div>
  );
}
