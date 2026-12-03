/**
 * Identity of the source behind the bundled glacier mass change dataset: the GlaMBIE 1.0.0 release
 * of 16 July 2024. No file or network access, so Jest can import it. The release "will not be
 * updated"; if a new one appears, update this file by hand and regenerate the dataset.
 *
 * See `docs/data-sources/glacier-melting.md` for where the files come from.
 */

export const GLAMBIE_SOURCE = {
  /** DOI of the dataset release (GlaMBIE 1.0.0, WGMS and ESA). */
  doi: '10.5904/wgms-glambie-2024-07',
  /** Date the release was published, `YYYY-MM-DD`. */
  releaseDate: '2024-07-16',
  /** First and last calendar year of every file: 24 rows each. */
  startYear: 2000,
  endYear: 2023,
  /** Folder of the release that holds the calendar-year results. */
  folder: 'glambie_results_20240716/calendar_years',
};

/** The global file: the total the regional files must add up to. */
export const GLOBAL_FILE = '0_global.csv';
export const GLOBAL_REGION = 'global';

/** The 19 glacier regions of the release: `<number>_<slug>.csv` holds the region `<slug>`. */
export const GLAMBIE_REGIONS = [
  { number: 1, slug: 'alaska' },
  { number: 2, slug: 'western_canada_us' },
  { number: 3, slug: 'arctic_canada_north' },
  { number: 4, slug: 'arctic_canada_south' },
  { number: 5, slug: 'greenland_periphery' },
  { number: 6, slug: 'iceland' },
  { number: 7, slug: 'svalbard' },
  { number: 8, slug: 'scandinavia' },
  { number: 9, slug: 'russian_arctic' },
  { number: 10, slug: 'north_asia' },
  { number: 11, slug: 'central_europe' },
  { number: 12, slug: 'caucasus_middle_east' },
  { number: 13, slug: 'central_asia' },
  { number: 14, slug: 'south_asia_west' },
  { number: 15, slug: 'south_asia_east' },
  { number: 16, slug: 'low_latitudes' },
  { number: 17, slug: 'southern_andes' },
  { number: 18, slug: 'new_zealand' },
  { number: 19, slug: 'antarctic_and_subantarctic' },
];

/** File name of a region. */
export function regionFile({ number, slug }) {
  return `${number}_${slug}.csv`;
}
