import { CountryFlag } from '@/components/CountryFlag';
import {
  airQualityChanges,
  CHANGE_MIN_POPULATION,
  type PlaceChange,
} from '@/lib/airQualityFigures';
import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { formatOneDecimal, formatSignedWhole } from '@/lib/formatNumber';
import type { LifeExpectancyData, Pm25Data } from '@eco-metrics/shared';

interface AirQualityChangesProps {
  pm25: Pm25Data;
  lifeExpectancy: LifeExpectancyData;
}

const HEADING_ID = 'air-quality-changes-heading';
const MILLION = 1_000_000;

function ChangeList({
  id,
  title,
  changes,
}: Readonly<{ id: string; title: string; changes: readonly PlaceChange[] }>) {
  return (
    <div>
      <h3 id={id} className="mb-2 text-base font-semibold text-fg sm:text-lg">
        {title}
      </h3>
      <ol aria-labelledby={id} className="divide-y divide-line-subtle">
        {changes.map(({ code, iso2, name, from, to, percent }) => (
          <li key={code} className="flex items-center gap-2 py-2.5">
            <CountryFlag iso2={iso2} lazy />
            <span className="min-w-0 grow">
              <span className="block font-medium text-fg">{name}</span>
              <span className="block text-sm tabular-nums text-fg-secondary">
                {`${formatOneDecimal(from)} → ${formatOneDecimal(to)} µg/m³`}
              </span>
            </span>
            <strong className="text-lg font-bold tabular-nums text-fg">
              {`${formatSignedWhole(percent)}%`}
            </strong>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The places whose air changed the most since the first year, as server-rendered text. */
export function AirQualityChanges({ pm25, lifeExpectancy }: Readonly<AirQualityChangesProps>) {
  const { startYear, endYear, places, cleaner, falls, rises } = airQualityChanges(
    pm25,
    lifeExpectancy,
  );
  if (places === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby={HEADING_ID}
      data-testid="air-quality-changes"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        Who cleaned up and who got worse
      </h2>
      <p className="mb-6 text-fg-body">
        <strong className="font-bold text-fg">{`${cleaner} of ${places} places`}</strong>
        {` have cleaner air in ${endYear} than in ${startYear}.`}
      </p>
      <div className="grid gap-8 sm:grid-cols-2">
        {falls.length > 0 ? (
          <ChangeList id="air-quality-falls" title="Improved the most" changes={falls} />
        ) : null}
        {rises.length > 0 ? (
          <ChangeList id="air-quality-rises" title="Worsened the most" changes={rises} />
        ) : null}
      </div>
      <p className="mt-4 text-sm text-fg-muted">
        {`Change in PM2.5 between ${startYear} and ${endYear}, among places with at least ${CHANGE_MIN_POPULATION / MILLION} million people.`}
      </p>
    </section>
  );
}
