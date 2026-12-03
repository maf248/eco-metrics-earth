import type { DataSourceLicense, DataSourceOrigin } from '@eco-metrics/shared';

import { WGMS_PUBLISHER } from '../../../common/publishers/publishers';

/**
 * Mean annual mass balance of the WGMS reference glaciers. The link on the WGMS website carries a
 * `?db=<version>` parameter, but the server answers with the same bytes without it (it is a cache
 * buster, not a selector), so the bare file is always the latest published one.
 */
export const WGMS_FILE = 'mb_ref.csv';

/** Exact header of the file: a different one means a different layout. */
export const WGMS_HEADER = 'Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970';

/** The year the cumulative column is relative to; its own cumulative value is 0. */
export const WGMS_REFERENCE_YEAR = 1970;

/** The cumulative value of a year may differ from the previous one plus the annual value by this much (mm). */
export const WGMS_CUMULATIVE_TOLERANCE_MM = 2;

/** License of WGMS and of GlaMBIE, which WGMS publishes: its data policy. The wording is the publisher's. */
export const WGMS_LICENSE: DataSourceLicense = {
  name: WGMS_PUBLISHER.license,
  url: 'https://wgms.ch/data_policy/',
};

/**
 * Upstream producer of the reference glacier series: WGMS itself, through the Fluctuations of
 * Glaciers (FoG) database. The data policy asks for correct citation (the database version) and
 * for acknowledging WGMS and/or the original investigators. The database version DOI is a
 * constant: review it, and the policy, whenever the page shows a year past 2025 (the CSV carries
 * no version of its own).
 */
export const WGMS_ORIGIN: DataSourceOrigin = {
  producer: 'World Glacier Monitoring Service (WGMS)',
  title: 'Fluctuations of Glaciers (FoG) Database: mean annual mass balance of reference glaciers',
  url: 'https://wgms.ch/global-glacier-state/',
  license: WGMS_LICENSE,
  notice: 'Data by the World Glacier Monitoring Service (WGMS) and the original investigators.',
  citation:
    'WGMS (2026): Fluctuations of Glaciers (FoG) Database. World Glacier Monitoring Service ' +
    '(WGMS), Zurich, Switzerland, doi:10.5904/wgms-fog-2026-02-10',
};
