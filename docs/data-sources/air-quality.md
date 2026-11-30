# Air Quality

What people breathe (fine particles, PM2.5), what it costs them, who improved, what worked and where it comes from. Every source in use is ✅ commercial/ads OK (CC BY 4.0) and was checked at its origin on 30 Nov 2026.

## Sources in use

| Data                                        | Producer                                                                                         | Reached through                                                                      | Span      | License   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | --------- | --------- |
| PM2.5 by place (population-weighted)        | SatPM V5.GL.06, Atmospheric Composition Analysis Group, Washington University in St. Louis       | OWID chart `outdoor-air-pollution-exposure`, indicator 1229362 (live, with snapshot) | 1998–2024 | CC BY 4.0 |
| Emissions of SO₂, NOₓ, black carbon and NH₃ | Community Emissions Data System (CEDS)                                                           | OWID chart `long-run-air-pollution`, indicator 1013701 (live, with snapshot)         | 1950–2022 | CC BY 4.0 |
| Years of life lost by place                 | Air Quality Life Index (AQLI), Energy Policy Institute at the University of Chicago, Update 2025 | Bundled: `gadm0.zip` of `aqli-epic/aqli-update` on GitHub, column `llpp_who`         | 1998–2023 | CC BY 4.0 |
| World population above 5 and 35 µg/m³       | SatPM V5.GL.06 region summaries                                                                  | Bundled: `GlobalPM25-V5GL06-Annual-1998-2024-wThresFrac.csv` on the SatPM bucket     | 1998–2024 | CC BY 4.0 |
| Sources of PM2.5 by country                 | McDuffie et al. 2021, Nature Communications 12:3594, Supplementary Data 1                        | Bundled: Excel workbook                                                              | 2017      | CC BY 4.0 |

Nothing here is real time: the page shows yearly averages and says so.

### Why the AQLI 2025 release

The AQLI repository also publishes 2026 files, but says they should not be treated as a finalized release until its report is published. The page uses the last finalized one; the monthly check reports when that changes.

### Computed by eco-metrics earth

- World years of life lost: mean of `llpp_who` weighted by the population of the file (one value per place for every year).
- World share above a threshold: mean of the regional shares weighted by the population of that year.
- Source groups: the 20 columns of the workbook added into 10 groups; a row adds up to 99.5–100.4 because of the source's own rounding and is not rescaled. A small negative remainder in "other" becomes 0 (Kuwait then adds up to 101.2).
- On the page: multiples of the WHO guideline, months of life, rankings and changes over time.

### Known gaps

- AQLI has no Hong Kong or Macao, so they have PM2.5 and no years of life lost.
- AQLI counts only human-made PM2.5, while the SatPM map includes natural dust.
- The sources study covers 204 countries and one year.

## Updating the datasets

`.github/workflows/air-quality-data-check.yml` runs `scripts/check-air-quality-source.mjs` monthly and opens an issue when AQLI finalizes a release or SatPM revises or extends its file.

1. Put these four files in one folder, outside the repository, with these names:

   | Name                                 | Download                                                                                                                                                     |
   | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `aqli-gadm0.zip`                     | `https://raw.githubusercontent.com/aqli-epic/aqli-update/main/AQLI%20Annual%20Update%202025%20data/gadm0.zip`                                                |
   | `satpm-thresholds.csv`               | `https://satpmdata.s3.amazonaws.com/V5GL06/RegionSummaries/GlobalPM25-V5GL06-Annual-1998-2024-wThresFrac.csv`                                                |
   | `mcduffie-sectors.xlsx`              | `https://static-content.springer.com/esm/art%3A10.1038%2Fs41467-021-23853-y/MediaObjects/41467_2021_23853_MOESM4_ESM.xlsx`                                   |
   | `outdoor-air-pollution-exposure.csv` | `https://ourworldindata.org/grapher/outdoor-air-pollution-exposure.csv?v=1&csvType=full&useColumnShortNames=true` (names and codes of the places, no values) |

2. From the repo root: `npm run data:air-quality -- <folder> --retrieved YYYY-MM-DD`. The same files and date always give the same bytes.
3. Review the diff of `apps/api/src/modules/air-quality/data/`.
4. Update `AIR_QUALITY_SOURCES` in `scripts/lib/air-quality-source.mjs` and the names and years in `apps/api/src/modules/air-quality/air-quality-datasets.constants.ts`.
5. Run the tests and update the expectations tied to the data.
6. Commit the datasets and the source identity together.

## Evaluated and not used

| Source                                            | Why not                                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| IHME / Global Burden of Disease                   | ⚠️ Non-commercial: deaths from air pollution cannot be shown                                     |
| WHO Ambient Air Quality Database                  | ⚠️ WHO data is CC BY-NC-SA; only the guideline values, which are cited, come from WHO            |
| Open-Meteo Air Quality API                        | ⚠️ Non-commercial free tier                                                                      |
| OpenAQ API v3                                     | ⚠️ Commercial use depends on each underlying provider; key required                              |
| EPA AirNow API                                    | ⚠️ Terms restrict commercial redistribution; North America only                                  |
| OpenWeatherMap Air Pollution API                  | ✅ ODbL, commercial OK with attribution, free key. The option if real-time data is added one day |
| EU Copernicus Atmosphere Monitoring Service       | ✅ Commercial OK, but made for batch downloads (netCDF/GRIB)                                     |
| CEDS carbon monoxide and organic compounds (OWID) | ✅ Same license; left out to keep the payload small and the page simple                          |
