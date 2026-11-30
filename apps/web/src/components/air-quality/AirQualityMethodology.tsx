import Link from 'next/link';

import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import { ECO_CATEGORIES } from '@eco-metrics/shared';

const HEADING_ID = 'air-quality-methodology-heading';

/** Static notes on how to read the data; rendered whatever the state of the sections. */
export function AirQualityMethodology() {
  return (
    <section
      aria-labelledby={HEADING_ID}
      data-testid="air-quality-methodology"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        About the data
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-fg-secondary">
        <li>
          PM2.5 is the average of a whole year, weighted by where people live and estimated from
          satellites, models and ground monitors. It includes natural dust, and it is not a
          real-time air quality index: do not use it to decide what to do today.
        </li>
        <li>
          Years of life lost come from the Air Quality Life Index. They count only pollution from
          human activity above the WHO guideline, without natural dust and sea salt, so a place with
          a lot of desert dust can have dirty air and lose few years. The world figure is the
          average weighted by population, computed by eco-metrics earth.
        </li>
        <li>
          The class limits are the WHO guideline (5 µg/m³) and its interim targets (10, 15, 25 and
          35). The class names are ours. The WHO says there is no level below which fine particles
          are known to do no harm.
        </li>
        <li>
          Multiples of the guideline, shares of the world’s people, rankings and changes over time
          are computed by eco-metrics earth from the sources’ values.
        </li>
        <li>
          Sources of PM2.5 come from one study of the year 2017. The ten groups add up its
          categories, and “Other and unexplained” includes what its model cannot assign.
        </li>
        <li>
          Air pollutants and greenhouse gases often come from the same sources, but they are not the
          same problem: these particles harm the people who breathe them, while greenhouse gases
          warm the planet. See{' '}
          <Link href={`/${ECO_CATEGORIES.CO2_EMISSIONS}/`} className={LINK_CLASS_NAME}>
            CO2 Emissions
          </Link>
          .
        </li>
      </ul>
    </section>
  );
}
