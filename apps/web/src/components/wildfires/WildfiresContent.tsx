import { JsonLd } from '@/components/JsonLd';
import { shownPayload } from '@/components/ProviderBackedContent';
import { ProviderSection } from '@/components/ProviderSection';
import { RelatedCategoryLinks } from '@/components/RelatedCategoryLinks';
import { BurnedAreaExplorer } from '@/components/wildfires/BurnedAreaExplorer';
import { BurnedLandCover } from '@/components/wildfires/BurnedLandCover';
import { WildfireEmissionsExplorer } from '@/components/wildfires/WildfireEmissionsExplorer';
import { WildfiresAttribution } from '@/components/wildfires/WildfiresAttribution';
import { WildfiresKeyFigures } from '@/components/wildfires/WildfiresKeyFigures';
import { WildfiresMethodology } from '@/components/wildfires/WildfiresMethodology';
import { YearToDateExplorer } from '@/components/wildfires/YearToDateExplorer';
import { CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import { siteUrl } from '@/lib/siteUrl';
import type { WildfiresPayload } from '@/lib/wildfires';
import {
  BURNED_AREA_TITLE,
  EMISSIONS_TITLE,
  LAND_COVER_TITLE,
  WILDFIRES_INTRO,
  YEAR_TO_DATE_TITLE,
} from '@/lib/wildfiresCopy';
import { buildWildfiresDatasetJsonLd } from '@/lib/wildfiresStructuredData';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  BurnedAreaData,
  BurnedAreaToDateData,
  BurnedLandCoverData,
  WildfireEmissionsData,
} from '@eco-metrics/shared';

/** The sections of the page and the payload each read gives. */
export type WildfiresPayloads = {
  burnedArea: WildfiresPayload<BurnedAreaData>;
  yearToDate: WildfiresPayload<BurnedAreaToDateData>;
  landCover: WildfiresPayload<BurnedLandCoverData>;
  emissions: WildfiresPayload<WildfireEmissionsData>;
};

interface WildfiresContentProps {
  states: SectionStates<WildfiresPayloads>;
}

function BurnedAreaBody({ data: { data, meta } }: { data: WildfiresPayloads['burnedArea'] }) {
  return (
    <>
      <BurnedAreaExplorer data={data} />
      <WildfiresAttribution
        testId="burned-area-attribution"
        meta={meta}
        origins={[data.origin, data.landAreaOrigin]}
      />
    </>
  );
}

function YearToDateBody({ data: { data, meta } }: { data: WildfiresPayloads['yearToDate'] }) {
  return (
    <YearToDateExplorer
      data={data}
      attribution={
        <WildfiresAttribution
          testId="year-to-date-attribution"
          meta={meta}
          origins={[data.origin]}
        />
      }
    />
  );
}

function LandCoverBody({ data: { data, meta } }: { data: WildfiresPayloads['landCover'] }) {
  return (
    <>
      <BurnedLandCover data={data} />
      <WildfiresAttribution testId="land-cover-attribution" meta={meta} origins={[data.origin]} />
    </>
  );
}

function EmissionsBody({ data: { data, meta } }: { data: WildfiresPayloads['emissions'] }) {
  return (
    <WildfireEmissionsExplorer
      data={data}
      attribution={
        <WildfiresAttribution testId="emissions-attribution" meta={meta} origins={[data.origin]} />
      }
    />
  );
}

const RELATED = [
  {
    category: ECO_CATEGORIES.DEFORESTATION,
    description: 'forest area by country and tree cover loss by cause, wildfire included',
  },
  {
    category: ECO_CATEGORIES.CO2_EMISSIONS,
    description: 'CO2 emissions of every country, in total and per person',
  },
  {
    category: ECO_CATEGORIES.AIR_QUALITY,
    description: 'fine particles in the air of every country and where they come from',
  },
] as const;

/**
 * The wildfires page: the question, the key figures, four data sections with a provider state
 * each, the methodology note and related links. One `Dataset` JSON-LD describes the sections
 * that are shown.
 */
export function WildfiresContent({ states }: Readonly<WildfiresContentProps>) {
  const burnedArea = shownPayload(states.burnedArea);
  const jsonLd = buildWildfiresDatasetJsonLd({
    sections: {
      burnedArea,
      yearToDate: shownPayload(states.yearToDate),
      landCover: shownPayload(states.landCover),
      emissions: shownPayload(states.emissions),
    },
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.WILDFIRES}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <p className="mb-6 text-center text-fg-secondary">{WILDFIRES_INTRO}</p>
      {burnedArea ? <WildfiresKeyFigures data={burnedArea.data} /> : null}

      <ProviderSection
        headingId="burned-area-heading"
        title={BURNED_AREA_TITLE}
        state={states.burnedArea}
        Body={BurnedAreaBody}
        follows={false}
      />
      <ProviderSection
        headingId="year-to-date-heading"
        title={YEAR_TO_DATE_TITLE}
        state={states.yearToDate}
        Body={YearToDateBody}
      />
      <ProviderSection
        headingId="land-cover-heading"
        title={LAND_COVER_TITLE}
        state={states.landCover}
        Body={LandCoverBody}
      />
      <ProviderSection
        headingId="wildfire-emissions-heading"
        title={EMISSIONS_TITLE}
        state={states.emissions}
        Body={EmissionsBody}
      />

      <WildfiresMethodology />
      <RelatedCategoryLinks links={RELATED} />
    </div>
  );
}
