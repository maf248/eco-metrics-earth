# Glacier Melting

How much ice glaciers have lost, where, since when, and what daily sea ice looks like at both poles. The page combines three sources: GlaMBIE (global and regional glacier mass change, bundled), the WGMS reference glaciers (the long record since 1970) and the NSIDC Sea Ice Index (daily sea ice extent).

## Providers in use

### 1. GlaMBIE (Glacier Mass Balance Intercomparison Exercise), bundled

- **URL:** https://doi.org/10.5904/wgms-glambie-2024-07 (release 1.0.0 of 2024-07-16, published by WGMS with ESA).
- **License:** ✅ Commercial/ads OK. GlaMBIE is published by WGMS under the WGMS data policy (https://wgms.ch/data_policy/, checked 2026-12-02): "WGMS data are open access under the requirement of correct citation (see database version), which corresponds to a CC BY 4.0 license by Creative Commons." WGMS and/or the original investigators must be acknowledged.
- **Model:** Free, direct download. The release "will not be updated", so the data are **bundled** with the API as `apps/api/src/modules/glacier-melting/data/glacier-melting-glambie.json` (no runtime provider, never stale, never a 502).
- **Data:** Combined annual mass change of the world's glaciers (outside the two ice sheets) and of the 19 glacier regions, calendar years 2000 to 2023 (24 values each): mass change in Gt, its uncertainty and the thickness in metres of water equivalent (m w.e.).
- **Uncertainty:** the `combined_gt_errors` column is a **95% confidence interval**. Confirmed in the Nature paper (PMC11903323): the data's 2023 value of 120.16 Gt matches the paper's "548 ± 120 Gt" for 2023. The page says "95% CI" in the table header and the tooltip.
- **Files used:** `calendar_years/0_global.csv` and the 19 regional files `1_alaska.csv` to `19_antarctic_and_subantarctic.csv` (header `start_dates,end_dates,glacier_area,region,combined_gt,combined_gt_errors,combined_mwe,combined_mwe_errors`). The generator checks the header, the file set, 24 rows of whole calendar years, and that the regions add up to the global total.
- **Citation:** The GlaMBIE Team (2024): Glacier Mass Balance Intercomparison Exercise (GlaMBIE) Dataset 1.0.0. World Glacier Monitoring Service (WGMS), Zurich, Switzerland. https://doi.org/10.5904/wgms-glambie-2024-07. Related publication: The GlaMBIE Team (2025): Community estimate of global glacier mass changes from 2000 to 2023. Nature. https://doi.org/10.1038/s41586-024-08545-z.
- **Regenerate:** download the release's `calendar_years` folder and run `npm run data:glacier-melting -- <folder> --retrieved YYYY-MM-DD` (script `scripts/generate-glacier-melting-data.mjs`). The retrieval date is an argument, never the clock, so the same files give the same bytes. Source identity lives in `scripts/lib/glacier-melting-source.mjs`.
- **Caveat on region names:** "Greenland periphery" and "Antarctic and subantarctic" are the glaciers around the ice sheets, not the ice sheets (the sheets are not in GlaMBIE's glacier total).

### 2. WGMS reference glaciers (`mb_ref.csv`)

- **URL:** https://wgms.ch/data/faq/mb_ref.csv (information: https://wgms.ch/global-glacier-state/).
- **License:** ✅ Commercial/ads OK. Same WGMS data policy as above (https://wgms.ch/data_policy/, checked 2026-12-02): open access with correct citation, which "corresponds to a CC BY 4.0 license by Creative Commons".
- **Model:** Free, direct download, no key. Cached by the API (`WGMS_CACHE_TTL_SECONDS`, default 7 days).
- **Network:** `wgms.ch` has IPv4 and IPv6 addresses; on a network without IPv6 routing, Node's default 250 ms connection-attempt timeout also aborted the slow IPv4 connect (about 260 ms to Switzerland), so every fetch failed. The API raises that timeout to 1000 ms at bootstrap (`configureOutboundNetworking`).
- **File:** header `Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970`: the year, the number of reference glaciers, the mean annual mass balance in mm w.e. and the cumulative balance in mm w.e. relative to 1970. The cumulative value of 1970 is 0 and the cumulative value of a year is the previous one plus its annual value (from 1971). The parser checks that, with a 2 mm tolerance.
- **Averaging:** WGMS averages the glaciers of each of the 19 regions first and then the regions, so each region counts equally.
- **URL note:** the link on the WGMS site carries a `?db=<version>` parameter; the server answers with the same bytes without it (a cache buster, not a selector), so the bare URL always gives the latest published file.
- **Citation:** WGMS (2026): Fluctuations of Glaciers (FoG) Database. World Glacier Monitoring Service (WGMS), Zurich, Switzerland, doi:10.5904/wgms-fog-2026-02-10. The CSV carries no version of its own, so this DOI is a constant: review it, and the policy, whenever the page shows a year past 2025. Last verified: 2026-12-02.
- **Caveats:** the series starts in 1970 because earlier years rest on few glaciers (the count per year is in the file and shown on the page). A year's value can be revised in later database versions.

### 3. NSIDC Sea Ice Index, Version 4 (G02135)

- **URL:** https://nsidc.org/data/g02135/versions/4 (data: https://noaadata.apps.nsidc.org/NOAA/G02135/).
- **License:** ✅ Commercial/ads OK. Public domain. The NSIDC data policies page (https://nsidc.org/data/data-policies, checked 2026-12-02) says "Most of the data held by NSIDC are government-funded and in the public domain" and that restrictions are stated in the data set documentation; the G02135 page states none. NSIDC asks users to cite the data set. (The "Citation Policies" page is a different page and does not say public domain.)
- **Model:** Free, no key. Cached by the API (`NSIDC_CACHE_TTL_SECONDS`, default 6 hours, since the daily file updates every day).
- **Files used (4):** under `north/daily/data/` and `south/daily/data/`: `N_seaice_extent_daily_v4.0.csv`, `N_seaice_extent_climatology_1981-2010_v4.0.csv`, `S_seaice_extent_daily_v4.0.csv`, `S_seaice_extent_climatology_1981-2010_v4.0.csv`.
- **Daily file quirks:** the header is padded with spaces; the columns are `Year, Month, Day, Extent, Missing, Source Data` (extent in million km²); `Source Data` holds quoted lists with commas; before mid-1987 the data are every other day, and 3 December 1987 to 12 January 1988 is missing (the rows jump from 1987-12-02 to 1988-01-13); `-9999` marks a day without a valid extent.
- **Climatology quirks:** the first line is `std Years = 1981-2010`, then a column header and exactly 366 rows (`DOY` 001 to 366); only the average is used.
- **Leap-year result (verified at implementation, replaces the earlier assumption):** NSIDC's `DOY` is the plain day of the year, so `DOY` 60 is 29 February in a leap year and 1 March in any other year. The API aligns the average to calendar-day slots from that, so common years see no one-day shift. The chart's dashed average is one curve on a leap-year axis and uses the common-year rows, so a leap year's own line can be one day off after February; the table reads the average from the same slot as the chart, so a table row and the chart agree on a date. The earlier plan (read `DOY` n as the n-th day of a leap year) was not needed.
- **September mean:** needs at least 14 daily values in the month. The change over the record compares the mean September extent of the first and the latest 10 September means.
- **Citation:** Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. K., & Stafford, T. (2025). Sea Ice Index (G02135, Version 4) [Data Set]. Boulder, Colorado USA. National Snow and Ice Data Center. https://doi.org/10.7265/a98x-0f50 (verified 2026-12-02).

| Field            | GlaMBIE                 | WGMS `mb_ref.csv`          | NSIDC Sea Ice Index                            |
| ---------------- | ----------------------- | -------------------------- | ---------------------------------------------- |
| Base URL         | bundled (DOI above)     | `https://wgms.ch/data/faq` | `https://noaadata.apps.nsidc.org/NOAA/G02135/` |
| Auth             | None                    | None                       | None                                           |
| Free tier        | Yes                     | Yes                        | Yes                                            |
| Rate limit       | N/A                     | N/A (downloads)            | None                                           |
| Update frequency | None (release is final) | Annual                     | Daily                                          |
| Format           | CSV, bundled as JSON    | CSV                        | CSV                                            |
| API env          | none                    | `WGMS_BASE_URL`            | `NSIDC_BASE_URL`                               |

## Discarded sources

| Source                                                                 | Why it is not used                                                                                                              |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| OWID / EPA US reference glaciers (`cumulative-mass-balance-of-us-...`) | The slug no longer exists; it covered a handful of US glaciers only. The WGMS reference glaciers cover the world.               |
| WGMS Fluctuations of Glaciers (FoG) per-glacier database               | Large, per-glacier, an archive download; the page needs regional and global means, which GlaMBIE and `mb_ref.csv` already give. |
| NSIDC GLIMS glacier polygons                                           | A static inventory of outlines, not a time series; it would need server-side processing for a map this page does not have.      |
| NSIDC Data Map Services (WMS/WFS)                                      | Map tiles and vectors, not numbers; the page draws its own charts and tables.                                                   |
| NASA GRACE / GRACE-FO                                                  | Ice sheet mass, not glaciers; netCDF needing server-side processing and a free Earthdata login.                                 |
| NASA MEaSUREs / ICESat-2 products (NSIDC DAAC)                         | Need an Earthdata login and heavy netCDF/HDF5 processing; far beyond the scope of this page.                                    |
| OWID snow cover and ice sheet mass balance                             | The ice sheet series end in 2020, so they would show stale numbers.                                                             |

## Available Metrics

| Metric                                         | Provider in use     |
| ---------------------------------------------- | ------------------- |
| Global glacier mass change (Gt, m w.e.)        | GlaMBIE (bundled)   |
| Glacier mass change by region (19 regions)     | GlaMBIE (bundled)   |
| Cumulative mass balance since 1970 (m w.e.)    | WGMS `mb_ref.csv`   |
| Sea ice extent, daily, Arctic and Antarctic    | NSIDC Sea Ice Index |
| Sea ice 1981-2010 average, minimum and maximum | NSIDC Sea Ice Index |

## Integration Notes

- Each of the four API endpoints (`/api/v1/glacier-melting/global-mass-change`, `regions`, `reference-glaciers`, `sea-ice`) has its own provider state on the page; the two GlaMBIE endpoints are bundled and always fresh.
- The dependencies health check (`/api/v1/health/dependencies`) probes `wgms` and `nsidc`.
- E2E never reaches the live providers: the fixture server serves `/wgms` and `/nsidc` (see `apps/web/e2e/fixtures/wgms/README.md` and `apps/web/e2e/fixtures/nsidc/README.md`).
