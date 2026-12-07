import { DataSourcePublisher } from '@eco-metrics/shared';

/** Our World in Data, the single definition of its name and license. */
export const OWID_PUBLISHER: DataSourcePublisher = {
  provider: 'Our World in Data',
  license: 'CC BY 4.0',
  sourceUrl: 'https://ourworldindata.org',
};

/** Copernicus Climate Pulse (C3S, ERA5), the single definition of its name and license. */
export const COPERNICUS_CLIMATE_PULSE_PUBLISHER: DataSourcePublisher = {
  provider: 'Copernicus Climate Pulse',
  license: 'CC BY 4.0',
  sourceUrl: 'https://pulse.climate.copernicus.eu',
};

/** NOAA Laboratory for Satellite Altimetry, the single definition of its name and license. */
export const NOAA_LSA_PUBLISHER: DataSourcePublisher = {
  provider: 'NOAA Laboratory for Satellite Altimetry',
  license: 'Public domain',
  sourceUrl: 'https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/',
};

/** GBIF, which hosts the IUCN Red List checklist, the single definition of its name and license. */
export const GBIF_PUBLISHER: DataSourcePublisher = {
  provider: 'GBIF',
  license: 'CC BY 4.0',
  sourceUrl: 'https://www.gbif.org/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3',
};

/** World Bank Open Data, the single definition of its name and license. */
export const WORLD_BANK_PUBLISHER: DataSourcePublisher = {
  provider: 'World Bank Open Data',
  license: 'CC BY 4.0',
  sourceUrl: 'https://data.worldbank.org',
};

/**
 * World Glacier Monitoring Service, the single definition of its name and license. The same
 * wording covers GlaMBIE, which WGMS publishes: "open access under the requirement of correct
 * citation", which the WGMS data policy says corresponds to CC BY 4.0.
 */
export const WGMS_PUBLISHER: DataSourcePublisher = {
  provider: 'World Glacier Monitoring Service',
  license: 'Open access with citation, CC BY 4.0 per the WGMS data policy',
  sourceUrl: 'https://wgms.ch/',
};

/** National Snow and Ice Data Center (Sea Ice Index), the single definition of its name and license. */
export const NSIDC_PUBLISHER: DataSourcePublisher = {
  provider: 'National Snow and Ice Data Center',
  license: 'Public domain',
  sourceUrl: 'https://nsidc.org/data/g02135',
};

/**
 * OECD, which publishes the Global Plastics Outlook datasets, the single definition of its name
 * and license. Its open license is published under its terms and conditions.
 */
export const OECD_PUBLISHER: DataSourcePublisher = {
  provider: 'OECD',
  license: 'CC BY 4.0',
  sourceUrl: 'https://www.oecd.org/termsandconditions',
};

/**
 * FAOSTAT, the statistical database of the Food and Agriculture Organization of the United
 * Nations, the single definition of its name and license. Its datasets are CC BY 4.0 under the FAO
 * Statistical Database terms of use, which forbid using them to promote a commercial enterprise
 * or to suggest an FAO endorsement.
 */
export const FAOSTAT_PUBLISHER: DataSourcePublisher = {
  provider: 'FAOSTAT (Food and Agriculture Organization of the United Nations)',
  license: 'CC BY 4.0',
  sourceUrl: 'https://www.fao.org/faostat/',
};

/** Global Mangrove Watch, the single definition of its name and license (CC BY 4.0). */
export const GLOBAL_MANGROVE_WATCH_PUBLISHER: DataSourcePublisher = {
  provider: 'Global Mangrove Watch',
  license: 'CC BY 4.0',
  sourceUrl: 'https://www.globalmangrovewatch.org/',
};

/**
 * The bundled `restoration` section: the Potapov et al. tree cover change dataset (CC BY 4.0,
 * accessed through Global Nature Watch) and figures cited from reports and papers, each under its
 * own terms, credited next to the figure.
 */
export const REFORESTATION_RESTORATION_PUBLISHER: DataSourcePublisher = {
  provider: 'Potapov et al. (through Global Nature Watch) and cited publications',
  license: "CC BY 4.0 for the tree cover dataset; cited figures under their publishers' terms",
  sourceUrl: 'https://www.globalforestwatch.org/',
};
