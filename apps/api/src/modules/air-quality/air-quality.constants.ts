import {
  AirPollutant,
  AirPollutantId,
  DataSourceLicense,
  DataSourceOrigin,
  ECO_CATEGORIES,
  EcoCategory,
} from '@eco-metrics/shared';

export const AIR_QUALITY_CATEGORY: EcoCategory = ECO_CATEGORIES.AIR_QUALITY;

/** Snapshot keys: one per live endpoint, so one section failing never serves the other's data. */
export const PM25_SNAPSHOT_KEY = 'air-quality-pm25';
export const AIR_EMISSIONS_SNAPSHOT_KEY = 'air-quality-emissions';

/** The PM2.5 chart opens on its map tab, where OWID ignores part of the country selection. */
export const AIR_QUALITY_CHART_TAB = 'chart';

/** Population-weighted annual PM2.5 by place (SatPM). */
export const PM25_CHART = {
  slug: 'outdoor-air-pollution-exposure',
  column: 'population_weighted_pm25',
  metadataIndicatorId: 1229362,
} as const;

/** First year served and requested: the first year of the satellite series. */
export const PM25_START_YEAR = 1998;
export const PM25_DECIMALS = 1;
/** Also what the provider's indicator metadata must state as unit. */
export const PM25_UNIT = 'µg/m³';

/** Emissions of air pollutants by country (CEDS), one download for all columns. */
export const AIR_EMISSIONS_CHART = {
  slug: 'long-run-air-pollution',
  /** Indicator (sulfur dioxide) whose metadata names the dataset. */
  metadataIndicatorId: 1013701,
} as const;

/** First year served and requested: early enough to hold the peaks of the 1970s and 1980s. */
export const AIR_EMISSIONS_START_YEAR = 1950;
/** The source's inventories are not more precise than this, and it keeps the payload small. */
export const AIR_EMISSIONS_SIGNIFICANT_DIGITS = 3;
export const AIR_EMISSIONS_UNIT = 'thousand tonnes';
export const AIR_EMISSIONS_METADATA_UNIT = 'tonnes';
export const TONNES_PER_UNIT = 1_000;

/** A World series shorter than this means the chart answered with a single year. */
export const MIN_WORLD_YEARS = 2;

/** The pollutants in the order they are offered, with their provider column. */
export const AIR_POLLUTANTS: readonly (AirPollutant & { column: string })[] = [
  {
    id: 'so2',
    name: 'Sulfur dioxide (SO₂)',
    column: 'emissions__pollutant_so2__sector_all_sectors',
  },
  {
    id: 'nox',
    name: 'Nitrogen oxides (NOₓ)',
    column: 'emissions__pollutant_nox__sector_all_sectors',
  },
  {
    id: 'bc',
    name: 'Black carbon (soot)',
    column: 'emissions__pollutant_bc__sector_all_sectors',
  },
  {
    id: 'nh3',
    name: 'Ammonia (NH₃)',
    column: 'emissions__pollutant_nh3__sector_all_sectors',
  },
];

export const AIR_POLLUTANT_COLUMNS = Object.fromEntries(
  AIR_POLLUTANTS.map(({ id, column }) => [id, column]),
) as Record<AirPollutantId, string>;

/** License of every source of this category. */
export const AIR_QUALITY_LICENSE: DataSourceLicense = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

/** Producer of the PM2.5 values (license stated on the dataset's page). */
export const SATPM_ORIGIN: DataSourceOrigin = {
  producer: 'Atmospheric Composition Analysis Group, Washington University in St. Louis',
  title: 'SatPM V5.GL.06 surface PM2.5',
  url: 'https://www.satpm.org/v5-gl-06',
  license: AIR_QUALITY_LICENSE,
  notice: 'Estimates from satellites, models and ground monitors',
  citation:
    'van Donkelaar, A., Hammer, M. S., Bindle, L., Brauer, M., Brook, J. R., Garay, M. J., ' +
    'Hsu, N. C., Kalashnikova, O. V., Kahn, R. A., Lee, C., Levy, R. C., Lyapustin, A., ' +
    'Sayer, A. M., and Martin, R. V. 2021. Monthly Global Estimates of Fine Particulate Matter ' +
    'and Their Uncertainty. Environmental Science & Technology. doi:10.1021/acs.est.1c05309.',
};

/** Producer of the emissions values (license stated on the Zenodo record). */
export const CEDS_ORIGIN: DataSourceOrigin = {
  producer: 'Community Emissions Data System (CEDS)',
  title: 'CEDS v_2024_07_08 Release Emission Data',
  url: 'https://zenodo.org/records/12803197',
  license: AIR_QUALITY_LICENSE,
  notice: 'Values rounded by eco-metrics earth',
  citation:
    'Hoesly, R., Smith, S. J., Prime, N., Ahsan, H., Suchyta, H., O’Rourke, P., Crippa, M., ' +
    'Klimont, Z., Guizzardi, D., Behrendt, J., Feng, L., Harkins, C., McDonald, B., Mott, A., ' +
    'McDuffie, A., Nicholson, M., and Wang, S. 2024. CEDS v_2024_07_08 Release Emission Data. ' +
    'Zenodo. doi:10.5281/zenodo.12803197.',
};
