import type { DataSourceOrigin, SeaIceHemisphereId } from '@eco-metrics/shared';

/**
 * The four Sea Ice Index files per hemisphere: the daily extent and the 1981-2010 climatology,
 * as paths under `NSIDC_BASE_URL`.
 */
export const NSIDC_FILES: Record<SeaIceHemisphereId, { daily: string; climatology: string }> = {
  arctic: {
    daily: 'north/daily/data/N_seaice_extent_daily_v4.0.csv',
    climatology: 'north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv',
  },
  antarctic: {
    daily: 'south/daily/data/S_seaice_extent_daily_v4.0.csv',
    climatology: 'south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv',
  },
};

/** The probe of the dependencies check: the northern daily file. */
export const NSIDC_HEALTH_FILE = NSIDC_FILES.arctic.daily;

/** First column header of the daily file, whitespace removed (the file pads its header). */
export const NSIDC_DAILY_HEADER = 'Year,Month,Day,Extent,Missing,SourceData';

/** NSIDC's marker for a day without a valid extent. */
export const NSIDC_MISSING_EXTENT = -9999;

/** The climatology has one row per day of the year, 366 of them. */
export const NSIDC_CLIMATOLOGY_ROWS = 366;

/**
 * Upstream producer of the Sea Ice Index. NSIDC asks authors to cite the data set (the citation and
 * DOI below are copied from the dataset page, https://nsidc.org/data/g02135/versions/4, verified
 * 2 December 2026); the data come from NOAA at NSIDC and are served without a key. The NSIDC data
 * policies page (https://nsidc.org/data/data-policies, verified 2 December 2026) says "Most of the
 * data held by NSIDC are government-funded and in the public domain" and that copyright
 * restrictions are stated in the data set documentation; the G02135 page states none, so "Public
 * domain" is used, with that page as the license URL.
 */
export const NSIDC_ORIGIN: DataSourceOrigin = {
  producer: 'National Snow and Ice Data Center',
  title: 'Sea Ice Index, Version 4 (G02135)',
  url: 'https://nsidc.org/data/g02135/versions/4',
  license: { name: 'Public domain', url: 'https://nsidc.org/data/data-policies' },
  notice: 'Sea ice extent data are provided by the National Snow and Ice Data Center (NSIDC).',
  citation:
    'Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. K., & Stafford, T. ' +
    '(2025). Sea Ice Index (G02135, Version 4) [Data Set]. Boulder, Colorado USA. National Snow ' +
    'and Ice Data Center. https://doi.org/10.7265/a98x-0f50',
};
