import type { ComponentType } from 'react';

import { JsonLd } from '@/components/JsonLd';
import { PlasticCountriesSection } from '@/components/plastic-pollution/PlasticCountriesSection';
import { PlasticKeyFigures } from '@/components/plastic-pollution/PlasticKeyFigures';
import { PlasticLeakageSection } from '@/components/plastic-pollution/PlasticLeakageSection';
import { PlasticMethodologyNote } from '@/components/plastic-pollution/PlasticMethodologyNote';
import { PlasticOutlookSection } from '@/components/plastic-pollution/PlasticOutlookSection';
import { PlasticsUseSection } from '@/components/plastic-pollution/PlasticsUseSection';
import { PlasticWasteSection } from '@/components/plastic-pollution/PlasticWasteSection';
import type { ProviderPayload, SectionState } from '@/components/ProviderBackedContent';
import { ProviderSection } from '@/components/ProviderSection';
import { RelatedCategoryLinks } from '@/components/RelatedCategoryLinks';
import { CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import { deriveFunnelWaste, type FunnelWaste } from '@/lib/plasticLeakage';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import {
  buildPlasticPollutionDatasetJsonLd,
  type PlasticPollutionSections,
} from '@/lib/plasticPollutionStructuredData';
import { buildPlasticIntro } from '@/lib/plasticWaste';
import { siteUrl } from '@/lib/siteUrl';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  PlasticCountriesData,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticWasteData,
  PlasticsUseData,
} from '@eco-metrics/shared';

/** The five sections of the page and the payload each read gives. */
export type PlasticPollutionPayloads = {
  plasticsUse: PlasticPollutionPayload<PlasticsUseData>;
  waste: PlasticPollutionPayload<PlasticWasteData>;
  leakage: PlasticPollutionPayload<PlasticLeakageData>;
  countries: PlasticPollutionPayload<PlasticCountriesData>;
  outlook: PlasticPollutionPayload<PlasticOutlookData>;
};

interface PlasticPollutionContentProps {
  states: SectionStates<PlasticPollutionPayloads>;
}

/** The payload of a section whose data is shown (fresh, or under a stale notice). */
function shownPayload<P extends ProviderPayload>(state: SectionState<P>): P | undefined {
  return state.kind === 'fresh' || state.kind === 'stale-notice' ? state.payload : undefined;
}

/** The leakage section's body: it also reads the waste figures of the funnel's first two steps. */
function leakageBodyFor(
  waste: FunnelWaste | undefined,
): ComponentType<{ data: PlasticPollutionPayload<PlasticLeakageData> }> {
  function LeakageBody({ data }: Readonly<{ data: PlasticPollutionPayload<PlasticLeakageData> }>) {
    return <PlasticLeakageSection data={data} waste={waste} />;
  }
  return LeakageBody;
}

const RELATED = [
  {
    category: ECO_CATEGORIES.WASTE_RECYCLING,
    description: 'how much municipal waste countries generate and recycle',
  },
  {
    category: ECO_CATEGORIES.OCEAN_HEALTH,
    description: 'how the ocean’s temperature, sea level and acidity are changing',
  },
] as const;

/**
 * The plastic pollution page: a two-sentence intro, three key figures, five sections (each a card
 * with its own heading and provider state), the methodology note and the related links. One
 * `Dataset` JSON-LD describes the sections that are shown.
 */
export function PlasticPollutionContent({ states }: Readonly<PlasticPollutionContentProps>) {
  const sections: PlasticPollutionSections = {
    plasticsUse: shownPayload(states.plasticsUse),
    waste: shownPayload(states.waste),
    leakage: shownPayload(states.leakage),
    countries: shownPayload(states.countries),
    outlook: shownPayload(states.outlook),
  };
  const intro = sections.waste ? buildPlasticIntro(sections.waste.data) : undefined;
  const jsonLd = buildPlasticPollutionDatasetJsonLd({
    sections,
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.PLASTIC_POLLUTION}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });
  const funnelWaste =
    sections.waste && sections.leakage
      ? deriveFunnelWaste(sections.waste.data, sections.leakage.data.environment.year)
      : undefined;

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      {intro ? (
        <p className="mb-6 text-center text-fg-secondary" data-testid="plastic-intro">
          {intro}
        </p>
      ) : null}

      <PlasticKeyFigures sections={sections} />

      <ProviderSection
        headingId="plastic-use-heading"
        title="Plastics use"
        state={states.plasticsUse}
        Body={PlasticsUseSection}
        follows={false}
      />
      <ProviderSection
        headingId="plastic-waste-heading"
        title="What happens to plastic waste"
        state={states.waste}
        Body={PlasticWasteSection}
      />
      <ProviderSection
        headingId="plastic-leakage-heading"
        title="Plastic leakage into nature and the ocean"
        state={states.leakage}
        Body={leakageBodyFor(funnelWaste)}
      />
      <ProviderSection
        headingId="plastic-countries-heading"
        title="Plastic pollution by country"
        state={states.countries}
        Body={PlasticCountriesSection}
      />
      <ProviderSection
        headingId="plastic-outlook-heading"
        title="Plastic pollution outlook to 2060"
        state={states.outlook}
        Body={PlasticOutlookSection}
      />

      <PlasticMethodologyNote leakage={sections.leakage} />
      <RelatedCategoryLinks links={RELATED} />
    </div>
  );
}
