import type { ComponentType, ReactNode } from 'react';

import { DataAttribution } from '@/components/DataAttribution';
import { EndangeredSpeciesKeyFigures } from '@/components/endangered-species/EndangeredSpeciesKeyFigures';
import { IucnCategorySection } from '@/components/endangered-species/IucnCategorySection';
import { LivingPlanetIndexSection } from '@/components/endangered-species/LivingPlanetIndexSection';
import { SpeciesGroupsSection } from '@/components/endangered-species/SpeciesGroupsSection';
import { ThreatenedByCountrySection } from '@/components/endangered-species/ThreatenedByCountrySection';
import { JsonLd } from '@/components/JsonLd';
import { OriginCredit } from '@/components/OriginCredit';
import {
  ProviderBackedContent,
  type ProviderPayload,
  type SectionState,
} from '@/components/ProviderBackedContent';
import { StaleDataNotice } from '@/components/StaleDataNotice';
import { CARD_CLASS_NAME, CATEGORY_CONTENT_CLASS_NAME } from '@/lib/cardClassNames';
import type { SectionStates } from '@/lib/categoryPages';
import type { EndangeredSpeciesPayload } from '@/lib/endangeredSpecies';
import { buildEndangeredSpeciesDatasetJsonLd } from '@/lib/endangeredSpeciesStructuredData';
import { siteUrl } from '@/lib/siteUrl';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type {
  LivingPlanetIndexData,
  RedListData,
  ThreatenedByCountryData,
} from '@eco-metrics/shared';

/** The three sections of the page and the payload each provider read gives. */
export type EndangeredSpeciesPayloads = {
  redList: EndangeredSpeciesPayload<RedListData>;
  livingPlanetIndex: EndangeredSpeciesPayload<LivingPlanetIndexData>;
  threatenedByCountry: EndangeredSpeciesPayload<ThreatenedByCountryData>;
};

interface EndangeredSpeciesContentProps {
  states: SectionStates<EndangeredSpeciesPayloads>;
}

/** The payload of a section whose data is shown (fresh, or under a stale notice). */
function shownPayload<P extends ProviderPayload>(state: SectionState<P>): P | undefined {
  return state.kind === 'fresh' || state.kind === 'stale-notice' ? state.payload : undefined;
}

type RedListPayload = EndangeredSpeciesPayloads['redList'];

/** The "Data:" line of a GBIF block, with the IUCN credit, DOI and license. */
function RedListAttribution({ data, meta }: Readonly<RedListPayload>) {
  return (
    <DataAttribution
      testId="red-list-attribution"
      meta={meta}
      extra={<OriginCredit origin={data.origin} testId="red-list-origin" />}
    />
  );
}

const RED_LIST_HEADING_ID = 'red-list-heading';

/**
 * The three blocks fed by the GBIF payload: key figures (the stale notice sits under its heading,
 * once), the category donut and the groups. One provider state feeds all three.
 */
function RedListBlocks({
  data: payload,
  notice,
}: Readonly<{ data: RedListPayload; notice?: ReactNode }>) {
  const { data } = payload;
  const attribution = <RedListAttribution {...payload} />;
  return (
    <>
      <div className="mt-8">
        <EndangeredSpeciesKeyFigures data={data} notice={notice} attribution={attribution} />
      </div>
      <IucnCategorySection data={data} attribution={attribution} />
      <SpeciesGroupsSection data={data} attribution={attribution} />
    </>
  );
}

function RedListContent({ state }: Readonly<{ state: SectionState<RedListPayload> }>) {
  // A section whose read failed is left out entirely, heading included.
  if (state.kind === 'failed') {
    return null;
  }
  if (state.kind === 'fresh') {
    return <RedListBlocks data={state.payload} />;
  }
  if (state.kind === 'stale-notice') {
    return (
      <RedListBlocks
        data={state.payload}
        notice={<StaleDataNotice providerName={state.providerName} fetchedAt={state.fetchedAt} />}
      />
    );
  }
  return (
    <section aria-labelledby={RED_LIST_HEADING_ID} className={`mt-8 ${CARD_CLASS_NAME}`}>
      <h2 id={RED_LIST_HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        IUCN Red List
      </h2>
      <ProviderBackedContent state={state} Content={RedListBlocks} />
    </section>
  );
}

interface SectionCardProps<P extends ProviderPayload> {
  headingId: string;
  title: string;
  state: SectionState<P>;
  Body: ComponentType<{ data: P }>;
}

/**
 * One provider-backed block: a card with its own `<h2>`, the body (under a stale notice when the
 * data has aged) or the unavailable state in its place, under that same heading.
 */
function SectionCard<P extends ProviderPayload>({
  headingId,
  title,
  state,
  Body,
}: Readonly<SectionCardProps<P>>) {
  if (state.kind === 'failed') {
    return null;
  }
  return (
    <section aria-labelledby={headingId} className={`mt-8 ${CARD_CLASS_NAME}`}>
      <h2 id={headingId} className="mb-4 text-xl font-semibold text-fg">
        {title}
      </h2>
      <ProviderBackedContent state={state} Content={Body} />
    </section>
  );
}

function LivingPlanetIndexBody({
  data: { data, meta },
}: Readonly<{ data: EndangeredSpeciesPayloads['livingPlanetIndex'] }>) {
  return (
    <LivingPlanetIndexSection
      data={data}
      attribution={
        <DataAttribution
          testId="lpi-attribution"
          meta={meta}
          extra={<OriginCredit origin={data.origin} testId="lpi-origin" />}
        />
      }
    />
  );
}

function ThreatenedByCountryBody({
  data: { data, meta },
}: Readonly<{ data: EndangeredSpeciesPayloads['threatenedByCountry'] }>) {
  return (
    <ThreatenedByCountrySection
      data={data}
      attribution={
        <DataAttribution
          testId="threatened-attribution"
          meta={meta}
          extra={
            <>
              {data.origins.map((origin) => (
                <span key={origin.producer}>
                  <OriginCredit origin={origin} testId="threatened-origin" />{' '}
                </span>
              ))}
            </>
          }
        />
      }
    />
  );
}

/**
 * The endangered species page: an intro line, the three blocks fed by the Red List (key figures,
 * categories, groups), the Living Planet Index and the threatened species by country, each with
 * its own provider state, so an outage only takes its own section down. One `Dataset` JSON-LD
 * describes the sections that are shown.
 */
export function EndangeredSpeciesContent({ states }: EndangeredSpeciesContentProps) {
  const jsonLd = buildEndangeredSpeciesDatasetJsonLd({
    sections: {
      redList: shownPayload(states.redList),
      livingPlanetIndex: shownPayload(states.livingPlanetIndex),
      threatenedByCountry: shownPayload(states.threatenedByCountry),
    },
    pageUrl: `${siteUrl()}/${ECO_CATEGORIES.ENDANGERED_SPECIES}/`,
    dataSourcesUrl: `${siteUrl()}/data-sources/`,
  });

  return (
    <div className={CATEGORY_CONTENT_CLASS_NAME}>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <p className="text-center text-fg-secondary">
        How many species are threatened or extinct, by group and country, and how wildlife
        populations have changed since 1970.
      </p>

      <RedListContent state={states.redList} />
      <SectionCard
        headingId="living-planet-index-heading"
        title="Living Planet Index"
        state={states.livingPlanetIndex}
        Body={LivingPlanetIndexBody}
      />
      <SectionCard
        headingId="threatened-by-country-heading"
        title="Threatened species by country"
        state={states.threatenedByCountry}
        Body={ThreatenedByCountryBody}
      />
    </div>
  );
}
