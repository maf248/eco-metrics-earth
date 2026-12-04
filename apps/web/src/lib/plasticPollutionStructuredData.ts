import {
  buildMultiProviderDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import type {
  ApiResponseMeta,
  PlasticCountriesData,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticWasteData,
  PlasticsUseData,
} from '@eco-metrics/shared';

interface Payload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The sections that have data to show; an unavailable section is simply absent. */
export interface PlasticPollutionSections {
  plasticsUse?: Payload<PlasticsUseData>;
  waste?: Payload<PlasticWasteData>;
  leakage?: Payload<PlasticLeakageData>;
  countries?: Payload<PlasticCountriesData>;
  outlook?: Payload<PlasticOutlookData>;
}

interface StructuredDataInput {
  sections: PlasticPollutionSections;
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
 * schema.org `Dataset` of the plastic pollution page, built from the sections that are shown (an
 * unavailable or failed section contributes nothing; with none there is nothing to describe).
 * One dataset, not one block per chart. `isBasedOn` credits the OECD, Our World in Data (with
 * Cottom et al.) and Lebreton et al., each a `CreativeWork` with its license URL.
 */
export function buildPlasticPollutionDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const { plasticsUse, waste, leakage, countries, outlook } = sections;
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
  const variable = (name: string, unitText: string): void => {
    variableMeasured.push({ '@type': 'PropertyValue', name, unitText });
  };

  /** An OECD section: the provider is credited once, with its publications as the data. */
  const addOecd = (meta: ApiResponseMeta, origin: PlasticsUseData['origin']): void => {
    metas.push(meta);
    addWork(`provider:${meta.source.provider}`, buildProviderWork(meta));
    addWork(`origin:${origin.title}`, buildOriginWork(origin));
  };

  if (plasticsUse) {
    const { data, meta } = plasticsUse;
    addOecd(meta, data.origin);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable('World plastics use, in total and by application', data.unit);
    parts.push(`world plastics use by application, ${data.startYear} to ${data.endYear}`);
  }

  if (waste) {
    const { data, meta } = waste;
    addOecd(meta, data.origin);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable(`Plastic waste by end-of-life fate in ${data.regions.length - 1} regions`, data.unit);
    parts.push(`plastic waste by end-of-life fate, ${data.startYear} to ${data.endYear}`);
  }

  if (leakage) {
    const { data, meta } = leakage;
    addOecd(meta, data.origin);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable('Plastic leaked to rivers, lakes and the ocean, and accumulated stocks', data.unit);
    variable(
      `Macroplastic and microplastic leakage to the environment in ${data.environment.year}`,
      data.unit,
    );
    parts.push('plastic leakage into rivers, lakes and the ocean');
    addWork(`origin:${data.garbagePatch.origin.title}`, buildOriginWork(data.garbagePatch.origin));
  }

  if (countries) {
    const { data, meta } = countries;
    metas.push(meta);
    coverage.push(yearCoverage(data.year, data.year));
    variable('Plastic pollution by country, total', data.unit);
    variable('Plastic pollution by country, per person', data.perCapitaUnit);
    variable('Plastic waste generated per person', data.perCapitaUnit);
    parts.push(`plastic pollution of ${data.entities.length - 1} countries in ${data.year}`);
    addWork(`provider:${meta.source.provider}`, buildProviderWork(meta));
    addWork(`origin:${data.origin.title}`, buildOriginWork(data.origin));
  }

  if (outlook) {
    const { data, meta } = outlook;
    addOecd(meta, data.origin);
    coverage.push(yearCoverage(data.startYear, data.endYear));
    variable('Plastic waste, leakage and ocean stock in three scenarios', data.unit);
    parts.push(`three scenarios to ${data.endYear}`);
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
      name: 'Plastic pollution: use, waste, leakage into the ocean, pollution by country and outlook',
      description:
        `Plastic pollution indicators: ${parts.join('; ')}. From several providers, each credited ` +
        'with its own license and citation.',
      keywords: [
        'plastic pollution',
        'plastic waste',
        'plastic recycling',
        'ocean plastic',
        'plastic leakage',
        'plastics use',
        'Great Pacific Garbage Patch',
        'plastic pollution by country',
      ],
      temporalCoverage: `${from}/${to}`,
      variableMeasured,
      isBasedOn,
    },
  });
}
