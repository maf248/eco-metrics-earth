import type { ComponentType } from 'react';

import { JsonLd } from '@/components/JsonLd';
import type { ProviderPayload, SectionState } from '@/components/ProviderBackedContent';
import { ProviderSection } from '@/components/ProviderSection';
import { ForestCompositionSection } from '@/components/reforestation/ForestCompositionSection';
import { ForestExpansionSection } from '@/components/reforestation/ForestExpansionSection';
import { MangrovesSection } from '@/components/reforestation/MangrovesSection';
import { ReforestationKeyFigures } from '@/components/reforestation/ReforestationKeyFigures';
import { RestorationSection } from '@/components/reforestation/RestorationSection';
import { TreesClosingLine } from '@/components/reforestation/TreesClosingLine';
import { RelatedCategoryLinks } from '@/components/RelatedCategoryLinks';
import { CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import type { ReforestationPayload } from '@/lib/reforestation';
import {
  buildReforestationDatasetJsonLd,
  type ReforestationSections,
} from '@/lib/reforestationStructuredData';
import { siteUrl } from '@/lib/siteUrl';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  ForestCompositionData,
  ForestExpansionData,
  MangrovesData,
  PledgedPlantations,
  RestorationData,
} from '@eco-metrics/shared';

/** The four sections of the page and the payload each read gives. */
export type ReforestationPayloads = {
  composition: ReforestationPayload<ForestCompositionData>;
  expansion: ReforestationPayload<ForestExpansionData>;
  restoration: ReforestationPayload<RestorationData>;
  mangroves: ReforestationPayload<MangrovesData>;
};

interface ReforestationContentProps {
  states: SectionStates<ReforestationPayloads>;
}

/** The payload of a section whose data is shown (fresh, or under a stale notice). */
function shownPayload<P extends ProviderPayload>(state: SectionState<P>): P | undefined {
  return state.kind === 'fresh' || state.kind === 'stale-notice' ? state.payload : undefined;
}

/** The composition section's body: it also shows the cited plantation figure when it has it. */
function compositionBodyFor(
  plantations: PledgedPlantations | undefined,
): ComponentType<{ data: ReforestationPayloads['composition'] }> {
  function CompositionBody({ data }: Readonly<{ data: ReforestationPayloads['composition'] }>) {
    return <ForestCompositionSection data={data} plantations={plantations} />;
  }
  return CompositionBody;
}

const RELATED = [
  {
    category: ECO_CATEGORIES.DEFORESTATION,
    description: 'forest area, tree cover loss and the net change by country',
  },
  {
    category: ECO_CATEGORIES.ENDANGERED_SPECIES,
    description: 'forests and the species that live in them',
  },
] as const;

/**
 * The reforestation page: a static intro, the key figures, four sections (each a card with its
 * own heading and provider state), the closing line and the related links. One `Dataset` JSON-LD
 * describes the sections that are shown. A provider outage takes down only its own section; the
 * bundled sections (restoration and mangroves) never degrade.
 */
export function ReforestationContent({ states }: Readonly<ReforestationContentProps>) {
  const sections: ReforestationSections = {
    composition: shownPayload(states.composition),
    expansion: shownPayload(states.expansion),
    restoration: shownPayload(states.restoration),
    mangroves: shownPayload(states.mangroves),
  };
  const jsonLd = buildReforestationDatasetJsonLd({
    sections,
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.REFORESTATION}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <p className="mb-6 text-center text-fg-secondary" data-testid="reforestation-intro">
        Forests expand where trees are planted or regrow, and shrink where they are cleared.
        Official reports and satellites measure it differently, and this page shows both.
      </p>

      <ReforestationKeyFigures sections={sections} />

      <ProviderSection
        headingId="reforestation-composition-heading"
        title="Planted vs natural"
        state={states.composition}
        Body={compositionBodyFor(sections.restoration?.data.plantations)}
        follows={false}
      />
      <ProviderSection
        headingId="reforestation-expansion-heading"
        title="Forest expansion by country"
        state={states.expansion}
        Body={ForestExpansionSection}
      />
      <ProviderSection
        headingId="reforestation-restoration-heading"
        title="Pledges and potential"
        state={states.restoration}
        Body={RestorationSection}
      />
      <ProviderSection
        headingId="reforestation-mangroves-heading"
        title="Mangroves"
        state={states.mangroves}
        Body={MangrovesSection}
      />

      {sections.restoration ? <TreesClosingLine trees={sections.restoration.data.trees} /> : null}
      <RelatedCategoryLinks links={RELATED} />
    </div>
  );
}
