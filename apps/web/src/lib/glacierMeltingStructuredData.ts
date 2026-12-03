import {
  buildMultiProviderDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  buildSourceWork,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import { formatMetres } from '@/lib/glacierMeltingKeyFigures';
import { firstObservationDate } from '@/lib/seaIce';
import type {
  ApiResponseMeta,
  GlacierGlobalMassChangeData,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
} from '@eco-metrics/shared';

interface Payload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The sections that have data to show; an unavailable section is simply absent. */
export interface GlacierMeltingSections {
  globalMass?: Payload<GlacierGlobalMassChangeData>;
  regions?: Payload<GlacierRegionsData>;
  referenceGlaciers?: Payload<ReferenceGlaciersData>;
  seaIce?: Payload<SeaIceData>;
}

interface StructuredDataInput {
  sections: GlacierMeltingSections;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

/**
 * The data policy WGMS publishes GlaMBIE under. Its license is stated in words ("open access under
 * the requirement of correct citation ... which corresponds to a Creative Commons Attribution license"), not as a
 * Creative Commons name, so the policy page itself is the license URL.
 */
export const WGMS_DATA_POLICY_URL = 'https://wgms.ch/data_policy/';
/** The organisation behind both GlaMBIE and the reference glaciers, as the creator of the dataset. */
const WGMS_URL = 'https://wgms.ch/';

interface Coverage {
  from: string;
  to: string;
}

const yearCoverage = (startYear: number, endYear: number): Coverage => ({
  from: `${startYear}-01-01`,
  to: `${endYear}-12-31`,
});

/**
 * schema.org `Dataset` describing the data behind the glacier melting page, built from the
 * sections that are present (an unavailable or failed section contributes nothing, and with none
 * present there is nothing to describe). One dataset, not one block per chart. `isBasedOn` credits
 * GlaMBIE, the WGMS reference glaciers and the NSIDC Sea Ice Index, each typed `CreativeWork` with
 * its license URL.
 */
export function buildGlacierMeltingDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const { globalMass, regions, referenceGlaciers, seaIce } = sections;
  const metas: ApiResponseMeta[] = [];
  const coverage: Coverage[] = [];
  const variableMeasured: Record<string, unknown>[] = [];
  const isBasedOn: SourceWork[] = [];
  const parts: string[] = [];
  const credited = new Set<string>();
  const addWork = (key: string, work: SourceWork): void => {
    if (!credited.has(key)) {
      credited.add(key);
      isBasedOn.push(work);
    }
  };
  /** The static datasets are dated by their release; their creator is the organisation. */
  const asOrganisation = ({ source, ...rest }: ApiResponseMeta): ApiResponseMeta => ({
    ...rest,
    source: { ...source, sourceUrl: WGMS_URL },
  });
  const addGlambie = (meta: ApiResponseMeta, publication: { title: string; citation: string }) => {
    metas.push(asOrganisation(meta));
    addWork(
      `dataset:${publication.title}`,
      buildSourceWork({
        name: publication.title,
        url: meta.source.sourceUrl,
        publisher: { name: meta.source.provider, url: WGMS_URL },
        citation: publication.citation,
        license: WGMS_DATA_POLICY_URL,
      }),
    );
  };

  if (globalMass) {
    const { data, meta } = globalMass;
    addGlambie(meta, data.dataset);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: 'Annual mass change of the world’s glaciers',
      unitText: 'Gt',
    });
    parts.push(
      `the annual mass change of the world's glaciers in gigatonnes, ${data.startYear} to ${data.endYear}, with its uncertainty`,
    );
  }

  if (regions) {
    const { data, meta } = regions;
    addGlambie(meta, data.dataset);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: `Annual glacier mass change of ${data.regions.length} glacier regions`,
      unitText: 'Gt',
    });
    parts.push(`the mass change of ${data.regions.length} glacier regions`);
  }

  if (referenceGlaciers) {
    const { data, meta } = referenceGlaciers;
    const { cumulative, endYear, referenceYear, startYear } = data;
    // The retrieval time is not a data date: the series ends with its last year.
    metas.push({
      ...meta,
      source: { ...meta.source, sourceUrl: WGMS_URL, lastUpdated: `${endYear}-12-31` },
    });
    coverage.push(yearCoverage(startYear, endYear));
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: `Cumulative mass balance of the reference glaciers since ${referenceYear}`,
      unitText: 'm w.e.',
    });
    parts.push(
      `the cumulative mass balance of the WGMS reference glaciers since ${referenceYear} ` +
        `(${formatMetres(cumulative[cumulative.length - 1] / 1000)} m of water equivalent by ${endYear})`,
    );
    // WGMS is both the provider and the producer: it is credited once, as the origin, which
    // carries the license.
    addWork(`origin:${data.origin.title}`, buildOriginWork(data.origin));
  }

  if (seaIce) {
    const { data, meta } = seaIce;
    // The retrieval time is not a data date: the daily files end with their latest observation.
    metas.push({ ...meta, source: { ...meta.source, lastUpdated: data.latestDate } });
    coverage.push({
      from: firstObservationDate(data) ?? `${data.startYear}-01-01`,
      to: data.latestDate,
    });
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: 'Daily Arctic and Antarctic sea ice extent',
      unitText: data.unit,
    });
    parts.push(
      `the daily Arctic and Antarctic sea ice extent since ${data.startYear}, with the ` +
        `${data.baseline.startYear}–${data.baseline.endYear} average`,
    );
    addWork(`origin:${data.origin.title}`, buildOriginWork(data.origin));
    // NSIDC is both the provider and the producer: it is credited once, as the origin.
    if (meta.source.provider !== data.origin.producer) {
      addWork(`provider:${meta.source.provider}`, buildProviderWork(meta));
    }
  }

  if (metas.length === 0) {
    return undefined;
  }

  const from = coverage.map((entry) => entry.from).reduce((min, d) => (d < min ? d : min));
  const to = coverage.map((entry) => entry.to).reduce((max, d) => (d > max ? d : max));

  return buildMultiProviderDatasetJsonLd({
    metas,
    pageUrl,
    dataSourcesUrl,
    fields: {
      name: 'Glacier melting: glacier mass change, reference glaciers and sea ice extent',
      description:
        `Global glacier and sea ice indicators: ${parts.join('; ')}. From several providers, each ` +
        'credited with its own license and citation.',
      keywords: [
        'glacier melting',
        'glacier mass change',
        'glacier regions',
        'reference glaciers',
        'sea ice extent',
        'Arctic sea ice',
        'Antarctic sea ice',
        'sea level rise',
        'climate change',
      ],
      temporalCoverage: `${from}/${to}`,
      variableMeasured,
      isBasedOn,
    },
  });
}
