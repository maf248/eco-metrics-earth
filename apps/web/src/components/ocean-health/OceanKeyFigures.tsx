import type { ReactNode } from 'react';

import { KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import {
  deriveAcidityFigure,
  deriveOceanHeatPace,
  deriveSeaLevelPace,
  deriveSeaLevelRise,
  deriveSstFigure,
  deriveWarmingFigure,
} from '@/lib/oceanHealthKeyFigures';
import type { OceanHealthSections } from '@/lib/oceanHealthStructuredData';
import type { ApiResponseMeta, DataSourceOrigin } from '@eco-metrics/shared';

interface FigureProps {
  testId: string;
  label: string;
  value: ReactNode;
  /** One or two short lines under the value: its unit if long, when and against what. */
  children: ReactNode;
  /** One line on how the figure is calculated. */
  note: string;
  source: string;
}

/**
 * One figure. Below `sm` the figures stack, so a hairline between them keeps each one apart;
 * from `sm` up the two-column grid and its gap do that.
 */
function Figure({ testId, label, value, children, note, source }: FigureProps) {
  return (
    <li
      data-testid={testId}
      className="border-t border-line-divider py-6 first:border-t-0 first:pt-0 last:pb-0 sm:border-t-0 sm:py-0"
    >
      <p className="text-sm font-medium text-fg-secondary">{label}</p>
      <p className="mt-1 whitespace-nowrap text-3xl font-bold text-fg sm:text-4xl">{value}</p>
      <div className="mt-2 space-y-1 text-sm text-fg-body">{children}</div>
      <p className="mt-2 text-xs text-fg-muted">{note}</p>
      <p className="mt-2 text-xs text-fg-muted">Source: {source}</p>
    </li>
  );
}

/** The producer, and the republisher when it is a different organisation. */
function sourceOf(origin: DataSourceOrigin, meta: ApiResponseMeta, name = origin.producer): string {
  const provider = meta.source.provider;
  return provider === origin.producer ? name : `${name}, via ${provider}`;
}

interface OceanKeyFiguresProps {
  /** The sections whose payload is shown; a missing section contributes no figure. */
  sections: OceanHealthSections;
}

/**
 * The headline figures of the page, each derived from its own section's payload and naming its
 * period, method and source. A figure is left out when its section has no payload or, for the two
 * that claim something is speeding up, when the data do not support it. Server-rendered text with
 * the dates in `<time>`, so it is indexable and readable without JavaScript. The copy never says
 * "today": the page is cached for a day and every source lags real time.
 */
export function OceanKeyFigures({ sections }: OceanKeyFiguresProps) {
  const { sst, anomaly, heat, seaLevel, ph } = sections;
  const figures: ReactNode[] = [];

  if (sst) {
    const { data, meta } = sst;
    const { unit, coverage, baseline, startYear } = data;
    const { latest, record } = deriveSstFigure(data);
    figures.push(
      <Figure
        key="sst"
        testId="ocean-key-figure-sst"
        label="Latest daily sea surface temperature"
        value={`${latest.sst}\u00a0${unit}`}
        note="The anomaly compares the day with the average of the same calendar day."
        source={meta.source.provider}
      >
        <p>
          <strong className="whitespace-nowrap font-semibold text-fg">
            {latest.anomaly}&nbsp;{unit}
          </strong>{' '}
          vs the {baseline.startYear}–{baseline.endYear} average, ocean between{' '}
          <span className="whitespace-nowrap">{coverage}</span>, on{' '}
          <time dateTime={latest.date}>{latest.dateText}</time>
          {latest.preliminary ? ' (preliminary value, may still change slightly)' : ''}
        </p>
        <p>
          {record ? (
            <>
              Daily record since {startYear}: {record.sst}&nbsp;{unit} on{' '}
              <time dateTime={record.date}>{record.dateText}</time>
            </>
          ) : (
            <>This is the daily record since {startYear}.</>
          )}
        </p>
      </Figure>,
    );
  }

  const warming = anomaly && deriveWarmingFigure(anomaly.data);
  if (anomaly && warming) {
    const { data, meta } = anomaly;
    figures.push(
      <Figure
        key="warming"
        testId="ocean-key-figure-warming"
        label="Ocean warming"
        value={`${warming.anomaly}\u00a0${data.unit}`}
        note="Annual average, against the pre-industrial reference period of this dataset."
        source={sourceOf(data.origin, meta)}
      >
        <p>
          World sea surface temperature in {warming.year}, vs the {data.baseline.startYear}–
          {data.baseline.endYear} average
        </p>
        <p>
          {warming.warmest
            ? `Warmest year: ${warming.warmest.year} (${warming.warmest.anomaly}\u00a0${data.unit})`
            : `The warmest year since ${warming.firstYear}.`}
        </p>
      </Figure>,
    );
  }

  const heatPace = heat && deriveOceanHeatPace(heat.data);
  if (heat && heatPace) {
    const { firstYear, splitYear, multiple, multipleText, recordYear, origin } = heatPace;
    figures.push(
      <Figure
        key="heat-pace"
        testId="ocean-key-figure-heat-pace"
        label="Ocean heat is building up faster"
        value={`Over ${multiple}×`}
        note={`Average heat gained per year down to 2,000\u00a0m. Values before ${splitYear} are five-year averages.`}
        source={sourceOf(origin, heat.meta)}
      >
        <p>
          Since {splitYear} the ocean has gained heat more than {multipleText} as in{' '}
          <span className="whitespace-nowrap">
            {firstYear}–{splitYear}
          </span>
          .
        </p>
        <p>{recordYear} holds the most heat on record.</p>
      </Figure>,
    );
  }

  const rise = seaLevel && deriveSeaLevelRise(seaLevel.data);
  if (seaLevel && rise) {
    const { data, meta } = seaLevel;
    figures.push(
      <Figure
        key="sea-level"
        testId="ocean-key-figure-sea-level"
        label="Sea level rise"
        value={`${rise.changeCmText}\u00a0cm`}
        note={`First and last complete years of satellite data, annual signal removed. Trend note: ${data.trend.note}.`}
        source={sourceOf(data.origin, meta)}
      >
        <p>
          Global mean sea level, {rise.firstYear} average to {rise.lastYear} average
        </p>
        <p>
          Trend: {data.trend.value}&nbsp;{data.trend.unit}
        </p>
      </Figure>,
    );
  }

  const pace = seaLevel && deriveSeaLevelPace(seaLevel.data);
  if (seaLevel && pace) {
    const { data, meta } = seaLevel;
    const { early, late, accelerationText } = pace;
    figures.push(
      <Figure
        key="sea-level-pace"
        testId="ocean-key-figure-sea-level-pace"
        label="Sea level is rising faster"
        value={
          <>
            <span aria-hidden="true">
              {early.rateText} → {late.rateText}
            </span>
            <span className="sr-only">
              from {early.rateText} to {late.rateText}
            </span>
          </>
        }
        note="Calculated by this site from the yearly averages of NOAA’s satellite data."
        source={sourceOf(data.origin, meta)}
      >
        <p>
          mm per year,{' '}
          <span className="whitespace-nowrap">
            {early.startYear}–{early.endYear}
          </span>{' '}
          compared with{' '}
          <span className="whitespace-nowrap">
            {late.startYear}–{late.endYear}
          </span>
        </p>
        <p>Each year the sea rises about {accelerationText}&nbsp;mm faster than the year before.</p>
      </Figure>,
    );
  }

  const acidity = ph && deriveAcidityFigure(ph.data);
  if (ph && acidity) {
    const { data, meta } = ph;
    figures.push(
      <Figure
        key="acidity"
        testId="ocean-key-figure-acidity"
        label="Ocean acidity"
        value={`${acidity.percentText}%`}
        note="Change in hydrogen ion concentration, which the pH scale measures logarithmically."
        source={sourceOf(data.origin, meta, data.origin.title)}
      >
        <p>
          {acidity.moreAcidic ? 'More' : 'Less'} acidic at {data.station}, {acidity.first.year}–
          {acidity.latest.year}
        </p>
        <p>
          pH {acidity.moreAcidic ? 'fell' : 'rose'} from {acidity.first.ph} to {acidity.latest.ph}{' '}
          (yearly averages)
        </p>
      </Figure>,
    );
  }

  if (figures.length === 0) {
    return null;
  }

  // The sentence says the annual reference period is the earlier one, so it has to be.
  const differentBaselines =
    sst && anomaly && warming && sst.data.baseline.startYear > anomaly.data.baseline.endYear
      ? { coverage: sst.data.coverage, daily: sst.data.baseline, annual: anomaly.data.baseline }
      : undefined;

  return (
    <section
      aria-label="Key figures"
      data-testid="ocean-key-figures"
      className={KEY_FIGURES_CLASS_NAME}
    >
      <ul className="grid sm:grid-cols-2 sm:gap-8">{figures}</ul>
      {differentBaselines && (
        <p className="mt-6 text-sm text-fg-muted" data-testid="ocean-key-figures-baselines">
          The two temperature anomalies are not directly comparable: the daily one covers one day of
          the ocean between {differentBaselines.coverage} against the{' '}
          {differentBaselines.daily.startYear}–{differentBaselines.daily.endYear} average, and the
          annual one a whole year of the world&rsquo;s ocean against the earlier{' '}
          {differentBaselines.annual.startYear}–{differentBaselines.annual.endYear} average.
        </p>
      )}
    </section>
  );
}
