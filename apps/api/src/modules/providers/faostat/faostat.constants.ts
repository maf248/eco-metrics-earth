import type { DataSourceLicense, DataSourceOrigin } from '@eco-metrics/shared';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';

import { FAOSTAT_PUBLISHER } from '../../../common/publishers/publishers';

import { FAOSTAT_COUNTRY_TABLE } from './faostat.areas';

/**
 * The FAOSTAT Land Use bulk download (domain `RL`, "Land, Inputs and Sustainability: Land Use").
 * The zip holds five files; only the two below are read.
 */
export const FAOSTAT_ZIP_FILE = 'Inputs_LandUse_E_All_Data_(Normalized).zip';
export const FAOSTAT_DATA_FILE = 'Inputs_LandUse_E_All_Data_(Normalized).csv';
export const FAOSTAT_AREA_CODES_FILE = 'Inputs_LandUse_E_AreaCodes.csv';

/** Exact headers of the two files: a different one means a different layout. */
export const FAOSTAT_HEADER =
  'Area Code,Area Code (M49),Area,Item Code,Item,Element Code,Element,Year Code,Year,Unit,Value,Flag,Note';
export const FAOSTAT_AREA_CODES_HEADER = 'Area Code,M49 Code,Area';

/** Number of columns of a data line. */
export const FAOSTAT_COLUMN_COUNT = 13;

/** The three items read. `Forest land` only checks the World; it is never served. */
export const FAOSTAT_ITEMS = {
  planted: 'Planted Forest',
  natural: 'Naturally regenerating forest',
  forest: 'Forest land',
} as const;

/** The only element read: the area. The same items also carry shares and carbon stocks. */
export const FAOSTAT_AREA_ELEMENT = 'Area';

/** The unit of every used row. */
export const FAOSTAT_UNIT = '1000 ha';

/** Hectares per unit of the file (thousand hectares). */
export const FAOSTAT_HECTARES_PER_UNIT = 1000;

/** The download may not exceed 10 MB (the real file is about 3 MB). */
export const FAOSTAT_MAX_DOWNLOAD_BYTES = 10 * 1024 * 1024;

/** The inflated CSV may not exceed 120 MB (the real one is about 50 MB). */
export const FAOSTAT_MAX_INFLATED_BYTES = 120 * 1024 * 1024;

/** FAO area code of the World. */
export const FAOSTAT_WORLD_AREA_CODE = 5000;

/** The World needs at least this many years of values. */
export const FAOSTAT_MIN_WORLD_YEARS = 30;

/** At least this many countries must have data. */
export const FAOSTAT_MIN_COUNTRIES = 100;

/** World planted plus natural may differ from the World forest land by this share (the real file: 0.05%). */
export const FAOSTAT_WORLD_TOLERANCE = 0.01;

/**
 * FAO area code to ISO 3166-1 alpha-3 of the current countries, plus the World (`OWID_WRL`). Every
 * other area (aggregates, former states, `China, mainland`) is dropped. The key is the FAO code,
 * never the M49 column, which is not ISO numeric for China.
 */
export const FAOSTAT_AREA_TO_ISO3: Readonly<Record<number, string>> = Object.freeze({
  [FAOSTAT_WORLD_AREA_CODE]: WORLD_ENTITY_CODE,
  ...Object.fromEntries(FAOSTAT_COUNTRY_TABLE.map(([areaCode, iso3]) => [areaCode, iso3])),
});

/** Display name of an entity code: the site's, not the FAO's. World is named here too. */
export const FAOSTAT_ENTITY_NAMES: Readonly<Record<string, string>> = Object.freeze({
  [WORLD_ENTITY_CODE]: 'World',
  ...Object.fromEntries(FAOSTAT_COUNTRY_TABLE.map(([, iso3, name]) => [iso3, name])),
});

/** What `Inputs_LandUse_E_AreaCodes.csv` must say for a mapped area code, as FAO writes it. */
export const FAOSTAT_AREA_CODE_NAMES: Readonly<Record<number, string>> = Object.freeze({
  [FAOSTAT_WORLD_AREA_CODE]: 'World',
  ...Object.fromEntries(
    FAOSTAT_COUNTRY_TABLE.map(([areaCode, , , faoName]) => [areaCode, faoName]),
  ),
});

/** License of FAOSTAT: CC BY 4.0 under the FAO Statistical Database terms of use. */
export const FAOSTAT_LICENSE: DataSourceLicense = {
  name: FAOSTAT_PUBLISHER.license,
  url: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en',
};

/**
 * Producer of the planted and naturally regenerating forest area. The notice follows the citation
 * format the FAO terms prescribe ("FAO. [year of last update]. [Name of database: Name of
 * dataset]. [URL] Licence: CC-BY-4.0."); the access date is left out because a constant has none.
 * The disclaimer carries the terms' no-endorsement and no-promotion condition. Review the year
 * whenever the zip's `Last-Modified` year changes.
 */
export const FAOSTAT_ORIGIN: DataSourceOrigin = {
  producer: 'Food and Agriculture Organization of the United Nations (FAO)',
  title: 'FAOSTAT: Land, Inputs and Sustainability: Land Use',
  url: 'https://www.fao.org/faostat/en/#data/RL',
  license: FAOSTAT_LICENSE,
  notice:
    'FAO. 2026. FAOSTAT: Land, Inputs and Sustainability: Land Use. ' +
    'https://www.fao.org/faostat/en/#data/RL. Licence: CC-BY-4.0.',
  citation:
    'Food and Agriculture Organization of the United Nations (2026). FAOSTAT: Land, Inputs and ' +
    'Sustainability: Land Use. Rome. https://www.fao.org/faostat/en/#data/RL. Licence: CC-BY-4.0.',
  disclaimer:
    'The FAO has not participated in, sponsored, approved or endorsed this use of its data.',
};
