import Link from 'next/link';

import { OriginCredit } from '@/components/OriginCredit';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import { findLeakageRegion } from '@/lib/plasticWaste';
import { PLASTIC_WORLD_REGION_ID } from '@eco-metrics/shared';
import type { PlasticLeakageData } from '@eco-metrics/shared';

interface PlasticMethodologyNoteProps {
  /** The shown leakage payload, for the floating plastic estimate; absent when not shown. */
  leakage?: PlasticPollutionPayload<PlasticLeakageData>;
}

/**
 * Why the estimates differ, in server-rendered text after the sections. The Kaandorp et al.
 * figure of floating plastic is read from the leakage payload and appears only here.
 */
export function PlasticMethodologyNote({ leakage }: Readonly<PlasticMethodologyNoteProps>) {
  const world = leakage && findLeakageRegion(leakage.data);
  const stock = world ? world.oceanStock[world.oceanStock.length - 1] : undefined;
  const floating = leakage?.data.floatingPlastic;
  // The World row is one of the regions of the payload, not a region of the OECD.
  const regionCount = leakage
    ? leakage.data.regions.filter(({ id }) => id !== PLASTIC_WORLD_REGION_ID).length
    : 0;

  return (
    <section
      aria-labelledby="plastic-methodology-heading"
      className="mt-8 text-sm text-fg-muted"
      data-testid="plastic-methodology"
    >
      <h2 id="plastic-methodology-heading" className="mb-2 text-base font-semibold text-fg">
        About these estimates
      </h2>
      <p>
        {leakage
          ? `The OECD figures are model estimates for ${regionCount} regions, not measurements. The latest year is ${leakage.data.endYear} and the data is not real time.`
          : 'The OECD figures are model estimates, not measurements, and the data is not real time.'}{' '}
        The world value is the sum of the regions. Cottom et al. count plastic burned in the open
        and the OECD does not, so the two are not comparable.
      </p>
      {leakage && floating && stock !== undefined ? (
        <p className="mt-2" data-testid="plastic-methodology-ocean">
          Estimates of plastic in the ocean vary widely: the OECD puts the accumulated stock at
          about {formatWhole(stock)}&nbsp;Mt in {leakage.data.endYear}, while Kaandorp et al.
          estimate about {formatOneDecimal(floating.massTonnes / 1_000_000)}&nbsp;Mt of buoyant
          plastic in {floating.year}. Floating plastic is only part of all plastic in the ocean.{' '}
          <OriginCredit origin={floating.origin} shownAbove={leakage.meta.source} />
        </p>
      ) : null}
      <p className="mt-2">
        See{' '}
        <Link href="/data-sources/" className={LINK_CLASS_NAME}>
          all data sources
        </Link>{' '}
        for the datasets and their licenses.
      </p>
    </section>
  );
}
