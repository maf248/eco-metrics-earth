import { GlacierKeyFigures } from '@/components/glacier-melting/GlacierKeyFigures';
import { GlacierRegionsSection } from '@/components/glacier-melting/GlacierRegionsSection';
import { GlacierSection } from '@/components/glacier-melting/GlacierSection';
import { GlobalMassSection } from '@/components/glacier-melting/GlobalMassSection';
import { ReferenceGlaciersSection } from '@/components/glacier-melting/ReferenceGlaciersSection';
import { SeaIceSection } from '@/components/glacier-melting/SeaIceSection';
import { JsonLd } from '@/components/JsonLd';
import type { ProviderPayload, SectionState } from '@/components/ProviderBackedContent';
import { CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import type { GlacierPayload } from '@/lib/glacierMelting';
import {
  buildGlacierIntro,
  deriveGlobalLossFigure,
  deriveSeaIceFigure,
} from '@/lib/glacierMeltingKeyFigures';
import {
  buildGlacierMeltingDatasetJsonLd,
  type GlacierMeltingSections,
} from '@/lib/glacierMeltingStructuredData';
import { siteUrl } from '@/lib/siteUrl';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  GlacierGlobalMassChangeData,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
} from '@eco-metrics/shared';

/** The four sections of the page and the payload each read gives. */
export type GlacierMeltingPayloads = {
  globalMass: GlacierPayload<GlacierGlobalMassChangeData>;
  regions: GlacierPayload<GlacierRegionsData>;
  referenceGlaciers: GlacierPayload<ReferenceGlaciersData>;
  seaIce: GlacierPayload<SeaIceData>;
};

interface GlacierMeltingContentProps {
  states: SectionStates<GlacierMeltingPayloads>;
}

/** The payload of a section whose data is shown (fresh, or under a stale notice). */
function shownPayload<P extends ProviderPayload>(state: SectionState<P>): P | undefined {
  return state.kind === 'fresh' || state.kind === 'stale-notice' ? state.payload : undefined;
}

/**
 * The glacier melting page: a one-sentence intro, the key figures (one per section that has
 * data), and four sections, each a card with its own heading and its own provider state. A
 * provider outage therefore only ever takes its own section, its own figure and its own clause of
 * the intro down. One `Dataset` JSON-LD describes the sections that are shown.
 */
export function GlacierMeltingContent({ states }: GlacierMeltingContentProps) {
  const sections: GlacierMeltingSections = {
    globalMass: shownPayload(states.globalMass),
    regions: shownPayload(states.regions),
    referenceGlaciers: shownPayload(states.referenceGlaciers),
    seaIce: shownPayload(states.seaIce),
  };
  const intro = buildGlacierIntro(
    sections.globalMass && deriveGlobalLossFigure(sections.globalMass.data),
    sections.seaIce && deriveSeaIceFigure(sections.seaIce.data),
  );
  const jsonLd = buildGlacierMeltingDatasetJsonLd({
    sections,
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.GLACIER_MELTING}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      {intro ? (
        <p className="mb-6 text-center text-fg-secondary" data-testid="glacier-intro">
          {intro}
        </p>
      ) : null}

      <GlacierKeyFigures sections={sections} />

      <GlacierSection
        headingId="glacier-global-heading"
        title="Global glacier loss"
        state={states.globalMass}
        Body={GlobalMassSection}
        follows={false}
      />
      <GlacierSection
        headingId="glacier-regions-heading"
        title="Glacier regions"
        state={states.regions}
        Body={GlacierRegionsSection}
      />
      <GlacierSection
        headingId="glacier-reference-heading"
        title="Long record: reference glaciers"
        state={states.referenceGlaciers}
        Body={ReferenceGlaciersSection}
      />
      <GlacierSection
        headingId="glacier-sea-ice-heading"
        title="Sea ice"
        state={states.seaIce}
        Body={SeaIceSection}
      />
    </div>
  );
}
