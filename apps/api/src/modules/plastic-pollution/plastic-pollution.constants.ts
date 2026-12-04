import {
  type DataSourceLicense,
  type DataSourceOrigin,
  ECO_CATEGORIES,
  type EcoCategory,
  PLASTIC_REGION_IDS,
  PLASTIC_SCENARIO_IDS,
  PLASTIC_WORLD_REGION_ID,
  type PlasticPublication,
} from '@eco-metrics/shared';

export const PLASTIC_POLLUTION_CATEGORY: EcoCategory = ECO_CATEGORIES.PLASTIC_POLLUTION;

/** The one live section keeps its own snapshot; the four bundled ones use none. */
export const PLASTIC_COUNTRIES_SNAPSHOT_KEY = 'plastic-pollution-countries';

/** License of every source of this category. */
export const PLASTIC_LICENSE: DataSourceLicense = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

/** The files bundled with the module. */
export const PLASTIC_OECD_FILE = 'plastic-pollution-oecd.json';
export const PLASTIC_CITED_FIGURES_FILE = 'plastic-pollution-cited-figures.json';

/** Year of release of the OECD datasets the bundled file comes from. */
export const OECD_PUBLISHED_YEAR = 2022;

/** Years the bundled series cover; a file that differs stops the boot. */
export const PLASTIC_USE_YEARS = { startYear: 1990, endYear: 2019 } as const;
export const PLASTIC_WASTE_YEARS = { startYear: 2000, endYear: 2019 } as const;
export const PLASTIC_OUTLOOK_YEARS = { startYear: 2019, endYear: 2060 } as const;
/** Year of the macro and micro leakage to the environment (the Baseline's first year). */
export const PLASTIC_ENVIRONMENT_YEAR = 2019;

/** Unit of every OECD series: millions of tonnes. */
export const PLASTIC_MASS_UNIT = 'Mt';

/** The two OECD publications and where each is cited from (DOIs from Crossref). */
export const OECD_OUTLOOK_PUBLICATION = {
  title: 'Global Plastics Outlook: Economic Drivers, Environmental Impacts and Policy Options',
  url: 'https://doi.org/10.1787/de747aef-en',
  citation:
    'OECD (2022), Global Plastics Outlook: Economic Drivers, Environmental Impacts and Policy ' +
    'Options, OECD Publishing, Paris, https://doi.org/10.1787/de747aef-en.',
} as const;

export const OECD_SCENARIOS_PUBLICATION = {
  title: 'Global Plastics Outlook: Policy Scenarios to 2060',
  url: 'https://doi.org/10.1787/aa1edf33-en',
  citation:
    'OECD (2022), Global Plastics Outlook: Policy Scenarios to 2060, OECD Publishing, Paris, ' +
    'https://doi.org/10.1787/aa1edf33-en.',
} as const;

function oecdOrigin({
  title,
  url,
  citation,
}: {
  title: string;
  url: string;
  citation: string;
}): DataSourceOrigin {
  return {
    producer: 'OECD',
    title,
    url,
    license: PLASTIC_LICENSE,
    notice: 'OECD data, modelled estimates, aggregated by eco-metrics earth',
    citation,
  };
}

/** Upstream producer of the historical series (use, waste and leakage). */
export const OECD_OUTLOOK_ORIGIN: DataSourceOrigin = oecdOrigin(OECD_OUTLOOK_PUBLICATION);
/** Upstream producer of the projections to 2060. */
export const OECD_SCENARIOS_ORIGIN: DataSourceOrigin = oecdOrigin(OECD_SCENARIOS_PUBLICATION);

export const OECD_OUTLOOK_DATASET: PlasticPublication = {
  title: OECD_OUTLOOK_PUBLICATION.title,
  citation: OECD_OUTLOOK_PUBLICATION.citation,
};
export const OECD_SCENARIOS_DATASET: PlasticPublication = {
  title: OECD_SCENARIOS_PUBLICATION.title,
  citation: OECD_SCENARIOS_PUBLICATION.citation,
};

/** Catalog ids of the static entries. */
export const PLASTIC_CATALOG_IDS = {
  oecd: 'plastic-pollution-oecd',
  garbagePatch: 'plastic-pollution-great-pacific-garbage-patch',
  floatingPlastic: 'plastic-pollution-floating-plastic',
} as const;

/** The regions of the OECD dataflows. Names are ours, never read from the file; World first. */
export const PLASTIC_REGION_NAMES: Readonly<Record<string, string>> = {
  [PLASTIC_WORLD_REGION_ID]: 'World',
  CAN: 'Canada',
  USA: 'United States',
  EUOECD: 'EU countries in the OECD',
  OECDA_O: 'Other OECD America',
  OECDS: 'OECD Asia',
  OECDEXEU: 'OECD Europe outside the EU',
  EUXOECD: 'EU countries outside the OECD',
  ESXOECD_O: 'Other non-OECD Eurasia',
  CHN: 'China',
  IND: 'India',
  A8: 'Latin America',
  F98: 'Middle East and North Africa',
  F_O: 'Other Africa',
  O6: 'Australia and New Zealand',
  S_O: 'Other Asia',
};

/** Region ids in payload order: World, then the 15 OECD regions. */
export const PLASTIC_PAYLOAD_REGION_IDS: readonly string[] = [
  PLASTIC_WORLD_REGION_ID,
  ...PLASTIC_REGION_IDS,
];

/** The scenarios (OECD labels `MODERATE_FULL` "Region Action policy scenario"), in payload order. */
export const PLASTIC_SCENARIO_NAMES: Readonly<
  Record<(typeof PLASTIC_SCENARIO_IDS)[number], string>
> = {
  baseline: 'Baseline',
  'regional-action': 'Regional Action',
  'global-ambition': 'Global Ambition',
};

/** The 13 applications in the order the payload lists them, with their names. */
export const PLASTIC_APPLICATIONS: readonly { id: string; name: string }[] = [
  { id: 'packaging', name: 'Packaging' },
  { id: 'building-construction', name: 'Building and construction' },
  { id: 'transportation', name: 'Transportation (excluding tyres)' },
  { id: 'tyres', name: 'Tyres' },
  { id: 'textiles-clothing', name: 'Textiles: clothing' },
  { id: 'textiles-other', name: 'Textiles: other' },
  { id: 'consumer-institutional', name: 'Consumer and institutional products' },
  { id: 'electrical-electronics', name: 'Electrical and electronics' },
  { id: 'industrial-machinery', name: 'Industrial machinery' },
  { id: 'personal-care', name: 'Personal care products' },
  { id: 'marine-coatings', name: 'Marine coatings' },
  { id: 'road-marking', name: 'Road marking' },
  { id: 'other', name: 'Other' },
];

/**
 * The by-country charts open on their map tab, where OWID ignores part of the country selection
 * (`plastic-pollution` answers with every entity and ignores `country`). The explicit tab and the
 * allowlist make the answer independent of the chart's default.
 */
export const PLASTIC_COUNTRIES_CHART_TAB = 'chart';

/** Cottom et al.'s total plastic pollution in tonnes (map-first chart). */
export const PLASTIC_TOTAL_CHART = {
  slug: 'plastic-pollution',
  column: 'plas_em',
  metadataIndicatorId: 1134064,
} as const;

/** Cottom et al.'s per person pollution and waste generation (scatter chart, two columns). */
export const PLASTIC_PER_PERSON_CHART = {
  slug: 'plastic-waste-vs-pollution',
  perCapitaColumn: 'plas_em_per_cap',
  wasteColumn: 'pwg_per_cap',
  perCapitaMetadataIndicatorId: 1134067,
  wasteMetadataIndicatorId: 1134053,
} as const;

/** What the indicator metadata must state as unit, and the units the payload serves. */
export const PLASTIC_TOTAL_METADATA_UNIT = 'tonnes';
export const PLASTIC_PER_PERSON_METADATA_UNIT = 'kilograms per person';
export const PLASTIC_TOTAL_UNIT = 't';
export const PLASTIC_PER_PERSON_UNIT = 'kg';

/** The only year of the estimate. */
export const PLASTIC_COUNTRIES_YEAR = 2020;

/** Fewer countries with a total than this means the chart answered with a selection, not all. */
export const PLASTIC_MIN_COUNTRIES = 150;

/** Cottom et al. 2024 (license stated in the OWID indicator metadata and on the article page). */
export const COTTOM_ORIGIN: DataSourceOrigin = {
  producer: 'Cottom et al.',
  title: 'A local-to-global emissions inventory of macroplastic pollution',
  url: 'https://doi.org/10.1038/s41586-024-07758-6',
  license: PLASTIC_LICENSE,
  notice: 'Estimates for 2020 of plastic waste emissions, including plastic burned in the open',
  citation:
    'Cottom, J. W., Cook, E., and Velis, C. A. (2024). A local-to-global emissions inventory of ' +
    'macroplastic pollution. Nature 633, 101–108. doi:10.1038/s41586-024-07758-6.',
};
