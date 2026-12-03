import type { DataSourceOrigin } from './data-sources';

/**
 * Gigatonnes of glacier mass whose melt raises the global mean sea level by one millimetre (the
 * conversion GlaMBIE uses: 362 Gt of water over the ocean's area). The web derives sea level
 * equivalents with it; the payloads never carry one.
 */
export const GLACIER_GT_PER_MM_SEA_LEVEL = 362;

/**
 * Density of glacier ice relative to water, used to turn metres of water equivalent into metres of
 * ice (`ice = water equivalent / 0.9`). The payloads never carry an ice thickness.
 */
export const ICE_TO_WATER_RATIO = 0.9;

/** The hemispheres of the sea ice payload, in the order they are served and offered. */
export const SEA_ICE_HEMISPHERE_IDS = ['arctic', 'antarctic'] as const;

export type SeaIceHemisphereId = (typeof SEA_ICE_HEMISPHERE_IDS)[number];

/** Publication a bundled glacier dataset comes from. */
export interface GlacierPublication {
  title: string;
  /** The citation the producer asks for, with its DOI. */
  citation: string;
}

/**
 * Payload of `GET /api/v1/glacier-melting/global-mass-change`: the GlaMBIE global glacier mass
 * change per calendar year, year-aligned (index `i` is the year `startYear + i`). Negative values
 * are ice lost. Cumulative sums and sea level equivalents are not carried: the web derives them.
 */
export interface GlacierGlobalMassChangeData {
  /** First calendar year (2000). */
  startYear: number;
  /** Last calendar year (2023). */
  endYear: number;
  dataset: GlacierPublication;
  /** Mass change of the calendar year in gigatonnes, rounded to 2 decimals. */
  gt: number[];
  /**
   * Uncertainty of `gt` in gigatonnes, rounded to 2 decimals (the dataset's own uncertainty of the
   * year, a 95% confidence interval: the Nature paper reports its results at the 1.96σ level).
   */
  gtError: number[];
  /** Thickness change in metres of water equivalent over the glacier area, 3 decimals. */
  mwe: number[];
}

/** One GlaMBIE glacier region, year-aligned like the global payload. */
export interface GlacierRegion {
  /** Region slug of the source files (for example `western_canada_us`). */
  id: string;
  /** GlaMBIE region number, 1 to 19. */
  number: number;
  /** Human-readable name, taken from a developer constant, never from the file. */
  name: string;
  /** Mass change in gigatonnes, rounded to 2 decimals. */
  gt: number[];
  /** Thickness change in metres of water equivalent over the region's glacier area, 3 decimals. */
  mwe: number[];
}

/**
 * Payload of `GET /api/v1/glacier-melting/regions`: the 19 GlaMBIE regions in number order. The
 * regions "Greenland periphery" and "Antarctic and subantarctic" are glaciers around the ice
 * sheets, not the ice sheets. Totals are not carried: the web sums them.
 */
export interface GlacierRegionsData {
  startYear: number;
  endYear: number;
  dataset: GlacierPublication;
  regions: GlacierRegion[];
}

/**
 * Payload of `GET /api/v1/glacier-melting/reference-glaciers`: the mean annual mass balance of the
 * WGMS reference glaciers from 1970, year-aligned (index `i` is the year `startYear + i`). Values
 * are whole millimetres of water equivalent; there is no `null`.
 */
export interface ReferenceGlaciersData {
  /** First year served (1970); earlier years rest on too few glaciers and are not served. */
  startYear: number;
  /** Latest year of the file. */
  endYear: number;
  /** Year the cumulative values are relative to (1970); its own value is 0. */
  referenceYear: number;
  /** Number of reference glaciers behind each year. */
  count: number[];
  /** Mean annual mass balance in mm w.e. */
  annual: number[];
  /**
   * Cumulative mass balance in mm w.e. relative to `referenceYear`: the annual values of the years
   * after it added up (the annual value of the reference year itself is not in it).
   */
  cumulative: number[];
  /** WGMS, with the citation of the Fluctuations of Glaciers database version. */
  origin: DataSourceOrigin;
}

/** One day of a sea ice series: its extent and the 1981-2010 average of the same calendar day. */
export interface SeaIceDay {
  /** ISO 8601 calendar date (`YYYY-MM-DD`). */
  date: string;
  /** Extent in million km2, at the source's 3 decimals. */
  extent: number;
  /** 1981-2010 average extent of the same calendar day, million km2. */
  climatology: number;
}

/** The sea ice series of one hemisphere. */
export interface SeaIceHemisphere {
  id: SeaIceHemisphereId;
  /**
   * One entry per year from `SeaIceData.startYear` to `endYear`, ascending. `values` always has 366
   * slots: the index is the day of the year in a leap year, so 1 March is the same slot in every
   * year and the 29 February slot is `null` in common years. `null` also marks a day without an
   * observation (the every-other-day years, the 1987-1988 gap, days after the latest observation),
   * never zero. Nothing is interpolated.
   */
  years: { year: number; values: (number | null)[] }[];
  /** 1981-2010 average extent per slot, same 366-slot indexing as `years[].values`. */
  climatology: (number | null)[];
  /** The latest observation. */
  latest: SeaIceDay;
  /** Day with the lowest extent of the series; a tie names the most recent date. */
  record: SeaIceDay;
  /** Observations of the 90 days up to and including `latest`, ascending. */
  recent: SeaIceDay[];
  /**
   * Lowest and highest daily extent of every complete year (a year with an observation in each of
   * its 12 months that is before the year of the latest observation, or whose latest observation is
   * 31 December): index `i` is the year `startYear + i`, `null` for a year in between that is not
   * complete. The first and the current year of the series are never in it.
   */
  annual: {
    startYear: number;
    endYear: number;
    minimum: (number | null)[];
    maximum: (number | null)[];
  };
  /**
   * Mean of the daily extents of September, year-aligned from `startYear` to the year of the latest
   * observation: `null` unless the month is complete (an observation exists after 30 September) and
   * has at least 14 daily values. Rounded to 3 decimals.
   */
  september: { startYear: number; endYear: number; mean: (number | null)[] };
}

/**
 * Payload of `GET /api/v1/glacier-melting/sea-ice`: the NSIDC Sea Ice Index daily extent of both
 * hemispheres, reduced to calendar-day series.
 */
export interface SeaIceData {
  /** Display unit (`million km²`). */
  unit: string;
  /** Reference period of every `climatology` (1981-2010). */
  baseline: { startYear: number; endYear: number };
  /** Year of the first observation (1978). */
  startYear: number;
  /** Year of the latest observation (never taken from the clock). */
  endYear: number;
  /** ISO date of the latest observation of the daily files. */
  latestDate: string;
  /** Arctic first, then Antarctic, as `SEA_ICE_HEMISPHERE_IDS`. */
  hemispheres: SeaIceHemisphere[];
  /** NSIDC, which produced the Sea Ice Index, with its citation and DOI. */
  origin: DataSourceOrigin;
}
