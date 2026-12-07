import {
  buildMultiProviderDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  licenseUrl,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import type {
  ApiResponseMeta,
  DataSourceOrigin,
  ForestCompositionData,
  ForestExpansionData,
  MangrovesData,
  RestorationData,
} from '@eco-metrics/shared';

interface Payload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The sections that have data to show; an unavailable or failed section is simply absent. */
export interface ReforestationSections {
  composition?: Payload<ForestCompositionData>;
  expansion?: Payload<ForestExpansionData>;
  restoration?: Payload<RestorationData>;
  mangroves?: Payload<MangrovesData>;
}

interface StructuredDataInput {
  sections: ReforestationSections;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

interface Coverage {
  from: string;
  to: string;
}

const yearCoverage = (startYear: number, endYear: number): Coverage => ({
  from: `${startYear}-01-01`,
  to: `${endYear}-12-31`,
});

/**
 * An origin is credited in the dataset only when its license is a Creative Commons one that
 * allows commercial use and derivatives (CC BY, CC BY-SA): a paper under non-commercial or
 * no-derivatives terms, or under publisher terms, stays out of `isBasedOn` and the license.
 */
function isOpenOrigin({ license }: DataSourceOrigin): boolean {
  return licenseUrl(license.name) !== undefined && !/-N[CD]/.test(license.name);
}

/**
 * schema.org `Dataset` of the reforestation page, built from the sections that are shown (an
 * unavailable or failed section contributes nothing; with none there is nothing to describe).
 * One dataset, not one block per chart. `isBasedOn` credits FAOSTAT, Our World in Data, the FAO
 * assessment, Potapov et al. and Global Mangrove Watch with their license URLs, and never a cited
 * work whose license is not open (the papers and reports of the restoration section).
 */
export function buildReforestationDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const { composition, expansion, restoration, mangroves } = sections;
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
  const addOrigin = (origin: DataSourceOrigin): void => {
    if (isOpenOrigin(origin)) {
      addWork(`origin:${origin.title}`, buildOriginWork(origin));
    }
  };
  const variable = (name: string, unitText: string): void => {
    variableMeasured.push({ '@type': 'PropertyValue', name, unitText });
  };

  if (composition) {
    const { data, meta } = composition;
    metas.push(meta);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable('Planted forest area', 'ha');
    variable('Naturally regenerating forest area', 'ha');
    parts.push(
      `planted and naturally regenerating forest area, ${data.startYear} to ${data.endYear}`,
    );
    addWork(`provider:${meta.source.provider}`, buildProviderWork(meta, data.dataset));
    addOrigin(data.origin);
  }

  if (expansion) {
    const { data, meta } = expansion;
    const last = data.periods[data.periods.length - 1];
    metas.push(meta);
    coverage.push(yearCoverage(data.periods[0].startYear, last.endYear));
    variable('Forest expansion, afforestation and deforestation by country', data.unit);
    parts.push(`forest expansion by country in ${data.periods.length} reporting periods`);
    addWork(`provider:${meta.source.provider}`, buildProviderWork(meta, data.dataset));
    addOrigin(data.origin);
  }

  if (restoration) {
    const { treeCoverChange } = restoration.data;
    const { origin } = treeCoverChange;
    // The cited publications are credited on the page, not in the dataset: the section's creator
    // is the open dataset's producer, dated by its retrieval.
    metas.push({
      ...restoration.meta,
      source: {
        ...restoration.meta.source,
        provider: origin.producer,
        sourceUrl: origin.url,
        license: origin.license.name,
      },
    });
    coverage.push(yearCoverage(treeCoverChange.startYear, treeCoverChange.endYear));
    variable('Net tree cover change by country', treeCoverChange.unit);
    parts.push(
      `net tree cover change ${treeCoverChange.startYear} to ${treeCoverChange.endYear} by country`,
    );
    addOrigin(origin);
  }

  if (mangroves) {
    const { data, meta } = mangroves;
    metas.push(meta);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable('Mangrove extent, gain and loss', 'km2');
    parts.push(`mangrove extent, gain and loss, ${data.startYear} to ${data.endYear}`);
    // Global Mangrove Watch is both the provider and the producer: credited once, as the origin.
    addOrigin(data.origin);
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
      name: 'Reforestation: planted forest, forest expansion, tree cover change and mangroves',
      description:
        `Forest and restoration indicators: ${parts.join('; ')}. From several providers, each ` +
        'credited with its own license and citation.',
      keywords: [
        'reforestation',
        'planted forest',
        'forest expansion',
        'afforestation',
        'forest restoration',
        'tree cover gain',
        'mangroves',
        'reforestation by country',
      ],
      temporalCoverage: `${from}/${to}`,
      variableMeasured,
      isBasedOn,
    },
  });
}
