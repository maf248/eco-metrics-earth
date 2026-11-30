import type { ReactNode } from 'react';

import { AirEmissionsSection } from '@/components/air-quality/AirEmissionsSection';
import { AirPollutionExplorer } from '@/components/air-quality/AirPollutionExplorer';
import { AirQualityChanges } from '@/components/air-quality/AirQualityChanges';
import { AirQualityKeyFigures } from '@/components/air-quality/AirQualityKeyFigures';
import { AirQualityMethodology } from '@/components/air-quality/AirQualityMethodology';
import { Pm25SourcesSection } from '@/components/air-quality/Pm25SourcesSection';
import { DataAttribution } from '@/components/DataAttribution';
import { JsonLd } from '@/components/JsonLd';
import { OriginCredit } from '@/components/OriginCredit';
import {
  ProviderBackedContent,
  type ProviderPayload,
  type SectionState,
} from '@/components/ProviderBackedContent';
import { AIR_EMISSIONS_TITLE } from '@/lib/airEmissions';
import { AIR_POLLUTION_TITLE, AIR_QUALITY_INTRO } from '@/lib/airPollution';
import type { AirQualityPayload } from '@/lib/airQuality';
import { buildAirQualityDatasetJsonLd } from '@/lib/airQualityStructuredData';
import { CARD_CLASS_NAME, CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import { PM25_SOURCES_TITLE } from '@/lib/pm25Sources';
import { siteUrl } from '@/lib/siteUrl';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  AirEmissionsData,
  AirQualityPublication,
  ApiResponseMeta,
  DataSourceOrigin,
  LifeExpectancyData,
  Pm25Data,
  Pm25ExposureData,
  Pm25SourcesData,
} from '@eco-metrics/shared';

/** The sections of the page and the payload each read gives. */
export type AirQualityPayloads = {
  pm25: AirQualityPayload<Pm25Data>;
  emissions: AirQualityPayload<AirEmissionsData>;
  lifeExpectancy: AirQualityPayload<LifeExpectancyData>;
  exposure: AirQualityPayload<Pm25ExposureData>;
  sources: AirQualityPayload<Pm25SourcesData>;
};

interface AirQualityContentProps {
  states: SectionStates<AirQualityPayloads>;
}

/** The payload of a section whose data is shown (fresh, or under a stale notice). */
function shownPayload<P extends ProviderPayload>(state: SectionState<P>): P | undefined {
  return state.kind === 'fresh' || state.kind === 'stale-notice' ? state.payload : undefined;
}

interface AttributionProps {
  testId: string;
  payload: {
    data: { origin: DataSourceOrigin } | { dataset: AirQualityPublication };
    meta: ApiResponseMeta;
  };
}

/** The "Data:" line of a payload, with the producer's credit or the publication's title. */
function Attribution({ testId, payload: { data, meta } }: Readonly<AttributionProps>) {
  const extra = 'origin' in data ? <OriginCredit origin={data.origin} /> : `${data.dataset.title}.`;
  return <DataAttribution testId={testId} meta={meta} extra={extra} />;
}

interface SectionProps<P extends ProviderPayload> {
  headingId: string;
  title: string;
  state: SectionState<P>;
  children: (payload: P) => ReactNode;
}

/**
 * One section: its cards (under a stale notice when the data has aged) or, when its provider gave
 * nothing usable, a card with the section's heading and the unavailable state. A section whose
 * read failed is left out, heading included.
 */
function AirQualitySection<P extends ProviderPayload>({
  headingId,
  title,
  state,
  children,
}: Readonly<SectionProps<P>>) {
  if (state.kind === 'failed') {
    return null;
  }
  const content = <ProviderBackedContent state={state} Content={({ data }) => children(data)} />;
  return shownPayload(state) ? (
    content
  ) : (
    <section aria-labelledby={headingId} className={`mt-8 ${CARD_CLASS_NAME}`}>
      <h2 id={headingId} className="mb-4 text-xl font-semibold text-fg">
        {title}
      </h2>
      {content}
    </section>
  );
}

/**
 * The air quality page: key figures, the map and the country card, the change lists, emissions,
 * sources and the notes. Every section reads its own state, so an outage removes only what depends
 * on it. One `Dataset` JSON-LD describes the sections that are shown.
 */
export function AirQualityContent({ states }: Readonly<AirQualityContentProps>) {
  const sections = {
    pm25: shownPayload(states.pm25),
    emissions: shownPayload(states.emissions),
    lifeExpectancy: shownPayload(states.lifeExpectancy),
    exposure: shownPayload(states.exposure),
    sources: shownPayload(states.sources),
  };
  const { lifeExpectancy, exposure } = sections;
  const jsonLd = buildAirQualityDatasetJsonLd({
    sections,
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.AIR_QUALITY}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });

  const lifeAttribution = (card: string): ReactNode =>
    lifeExpectancy ? (
      <Attribution testId={`life-expectancy-${card}-attribution`} payload={lifeExpectancy} />
    ) : null;

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <p className="mb-6 text-center text-fg-secondary">{AIR_QUALITY_INTRO}</p>

      <AirQualityKeyFigures
        pm25={sections.pm25?.data}
        lifeExpectancy={lifeExpectancy?.data}
        exposure={exposure?.data}
      />

      <AirQualitySection
        headingId="air-pollution-heading"
        title={AIR_POLLUTION_TITLE}
        state={states.pm25}
      >
        {(pm25) => (
          <>
            <AirPollutionExplorer
              pm25={pm25.data}
              lifeExpectancy={lifeExpectancy?.data}
              exposure={exposure?.data}
              mapAttributions={{
                pm25: (
                  <>
                    <Attribution testId="pm25-map-attribution" payload={pm25} />
                    {exposure ? (
                      <Attribution testId="exposure-attribution" payload={exposure} />
                    ) : null}
                  </>
                ),
                yearsLost: lifeAttribution('map'),
              }}
              trendAttributions={{
                pm25: (
                  <>
                    <Attribution testId="pm25-trend-attribution" payload={pm25} />
                    {lifeAttribution('cost')}
                  </>
                ),
                yearsLost: lifeAttribution('trend'),
              }}
            />
            {lifeExpectancy ? (
              <AirQualityChanges pm25={pm25.data} lifeExpectancy={lifeExpectancy.data} />
            ) : null}
          </>
        )}
      </AirQualitySection>

      <AirQualitySection
        headingId="air-emissions-heading"
        title={AIR_EMISSIONS_TITLE}
        state={states.emissions}
      >
        {(emissions) => (
          <AirEmissionsSection
            data={emissions.data}
            attribution={<Attribution testId="air-emissions-attribution" payload={emissions} />}
          />
        )}
      </AirQualitySection>

      <AirQualitySection
        headingId="pm25-sources-heading"
        title={PM25_SOURCES_TITLE}
        state={states.sources}
      >
        {(sources) => (
          <Pm25SourcesSection
            data={sources.data}
            attribution={<Attribution testId="pm25-sources-attribution" payload={sources} />}
          />
        )}
      </AirQualitySection>

      <AirQualityMethodology />
    </div>
  );
}
