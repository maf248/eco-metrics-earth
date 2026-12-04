# Plastic Pollution

Plastic only, from use to where it ends up: how much is used, what happens to it once it is waste (recycled, incinerated, landfilled, mismanaged), how much leaks into nature, rivers and the ocean, which countries pollute most, and where it is heading by 2060. Municipal waste in general (generation, composition, treatment) belongs to `waste-recycling` and is not repeated here.

## Sources in use

All sources below were checked at their origin on 4 Dec 2026. The four OECD sections and the cited figures are **bundled** with the API (never stale, never a `502`); only the countries section is live, through OWID.

| Data                                                                                                                                             | Producer                                                                              | Reached through                                                                                                                                                                    | Span                        | License                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------- |
| Plastics use (by application, primary vs. secondary), waste by end-of-life fate, leakage to the environment, rivers and the ocean, by 15 regions | OECD, _Global Plastics Outlook_ (2022)                                                | OECD SDMX API, no key: `https://sdmx.oecd.org/public/rest/data/OECD.ENV.EEI,<dataflow>,1.0/all?format=csvfilewithlabels`, dataflows `DSD_PU@DF_PU`, `DSD_PW@DF_PW`, `DSD_PL@DF_PL` | 1990–2019 (waste from 2000) | CC BY 4.0                              |
| Projections of plastics use, waste and leakage under three scenarios (Baseline, Regional Action, Global Ambition)                                | OECD, _Global Plastics Outlook: Policy Scenarios to 2060_ (2022)                      | Same API, dataflows `DSD_PU_P@DF_PU_P`, `DSD_PW_P@DF_PW_P`, `DSD_PL_P@DF_PL_P`                                                                                                     | 2019–2060                   | CC BY 4.0                              |
| Plastic pollution by country (total and per person) and plastic waste generation per person                                                      | Cottom et al. 2024, _Nature_ 633, 101–108, doi:10.1038/s41586-024-07758-6             | OWID charts `plastic-pollution` (indicator 1134064) and `plastic-waste-vs-pollution` (1134067, 1134053)                                                                            | 2020                        | CC BY 4.0 (paper); CC0 (data on Dryad) |
| Great Pacific Garbage Patch: mass, area and share of fishing nets                                                                                | Lebreton et al. 2018, _Scientific Reports_ 8, 4666, doi:10.1038/s41598-018-22939-w    | Figures cited from the paper                                                                                                                                                       | 2015–2016                   | CC BY 4.0                              |
| Floating plastic mass in the ocean (methodology note only)                                                                                       | Kaandorp et al. 2023, _Nature Geoscience_ 16, 689–694, doi:10.1038/s41561-023-01216-0 | Figures cited from the paper                                                                                                                                                       | 2020                        | CC BY 4.0                              |

Where each lives:

- **OECD** (six dataflows, retrieved 2026-12-04, OECD `lastUpdated` 2024-07-26): `apps/api/src/modules/plastic-pollution/data/plastic-pollution-oecd.json`, built by `npm run data:plastic-pollution`. The files of the four sections are slices of it.
- **Cited figures** (garbage patch: 79,000 t, range 45,000 to 129,000 t, 1.6 million km², 46% fishing nets, 94% of the pieces and 8% of the mass are microplastics, 2015–2016; floating plastic: 3.2 Mt in 2020; share of the Cottom et al. total burned in the open: 57%): `plastic-pollution-cited-figures.json`. Verified against the papers on 2026-12-04; the monthly check does not read the papers, so a human re-checks them when the generator runs.
- **Cottom et al.**: live through the OWID `OwidClient`, `plastic-pollution` (column `plas_em`, read with `tab=chart` and an explicit country allowlist) and `plastic-waste-vs-pollution` (columns `plas_em_per_cap`, `pwg_per_cap`); a snapshot (`plastic-pollution-countries`) serves it while OWID is down.

**OWID default-tab finding (verified 2026-12-04).** `plastic-pollution` is a map-first chart whose default selection is five countries. Without `tab`, or with `tab=map`, the CSV holds every entity (256 rows, 241 with a three-letter code) and ignores `country`; with `tab=chart` it returns only the countries asked for. `plastic-waste-vs-pollution` is a scatter plot whose CSV holds every entity with or without `country`. The API therefore passes the explicit tab and allowlist and keeps only allowlisted codes (plus World), so the answer never depends on a chart's default.

How the licenses were checked:

- **OECD**: the OECD made its data, publications and analysis open under CC BY 4.0 in July 2024 ([announcement](https://www.oecd.org/en/about/news/press-releases/2024/07/oecd-data-publications-and-analysis-become-freely-accessible.html)); OWID's metadata for the same OECD plastics datasets records CC BY 4.0 with `https://www.oecd.org/termsandconditions`.
- **Cottom et al. 2024**: the article is CC BY 4.0 (PMC11374682) and the dataset on Dryad (doi:10.5061/dryad.8cz8w9gxb) is CC0, as every Dryad dataset; OWID's indicator metadata records CC BY 4.0.
- **Lebreton et al. 2018** and **Kaandorp et al. 2023**: CC BY 4.0 on the article pages.

### Computed by eco-metrics earth

- **World** is the sum of the 15 OECD regions (the OECD publishes no world series for these measures); the API validates that the funnel steps decrease in every region.
- **Mismanaged or littered** waste is the OECD `MISMANAGED` fate plus the littered waste, shown as one fate of the waste split.
- **Leaked to the environment** is the OECD projections' `TOTAL` for 2019, macroplastics plus microplastics: 22.06 Mt, of which 19.38 macro and 2.68 micro. The historical `PL_MLW` series (19.18 Mt in 2019) is **not used**: it is the macroplastic leakage from mismanaged waste and littering only. Evidence (all from the six CSVs): 18.106 Mt `MISMANAGED` + 1.070 Mt `LITTERING` in `DF_PL_2019` is 19.176, which is `PL_MLW`; the projections' 2019 `TOTAL` 22.062 is macro 19.378 plus micro 2.684; the aquatic measures are continuous across both dataflows (leakage to water 6.09622 in both; ocean stock 30.408747 versus 30.408751). Showing 19.2 beside 22.1 for the same year would contradict itself, so the page uses one definition and always shows its macro and micro parts.
- **Funnel** of one year: waste, mismanaged, larger pieces leaked, to rivers, lakes and the ocean, to the ocean. The microplastics sit beside the third step because they do not come from waste.
- **Per-region totals, shares and the recycled share** are derived in the web app from the served series, never stored.

### Known gaps and caveats

- Nothing here is real time: the OECD series end in 2019 (projections aside) and Cottom et al. is a single year (2020).
- The OECD publishes regions, not countries; the only country-level source is Cottom et al.
- **The two main sources measure different things.** OECD leakage to the environment (≈22 Mt in 2019) does not count open burning as pollution; Cottom et al. (≈52 Mt in 2020) does, and about 57% of its total is burned in the open. The page uses OECD figures for the global story and Cottom et al. only for countries, with a note.
- Estimates of plastic in the ocean vary widely: OECD puts the accumulated stock at ≈30 Mt in 2019, while Kaandorp et al. estimate ≈3.2 Mt of buoyant plastic in 2020 (floating plastic is only part of all plastic in the ocean).
- The OECD policy scenarios and the application breakdown of plastics use exist for the world only, so those sections have no region selector. The two policy scenarios start from 22.08 Mt in 2019 against 22.06 Mt for the Baseline, a model artifact under 0.1%.
- Cottom et al. leave some countries without a per person value (27 entities in the 2020 response); the page shows an em dash and no rank, never zero. The largest per person value is Cambodia (about 25 kg).
- The map classes (per person 1, 5, 10 and 15 kg; total 10 kt, 100 kt, 500 kt and 1 Mt) hold 74, 11, 51, 58 and 22 countries per person and 126, 44, 48, 16 and 8 in total, verified on the 2020 data.

## Updating the dataset

- **Regenerate the OECD file:** `npm run data:plastic-pollution` (writes `plastic-pollution-oecd.json`; it checks the dataflow identities, the series lengths and the regional sums, and fails loudly otherwise; the funnel ordering is not checked by the generator but when the API starts, which refuses to boot on a file that breaks it). Commit the output with the date it was retrieved.
- **Monthly check:** `.github/workflows/plastic-pollution-data-check.yml` runs `scripts/check-plastic-pollution-source.mjs`, which lists every dataflow of the OECD agency and opens an issue when: a dataflow we use is missing or has a newer version; the CSV header or the SHA-256 of the sorted data lines of a used flow differs from the recorded one; its `last-modified` is later than the recorded one (compared as dates); or a new plastics-family dataflow (an id with a `PL`, `PU`, `PW` or `PLC` segment) appears that is neither used nor on the known-ignored list (the 2019 snapshots `DSD_PL_2019`, `DSD_PU_2019`, `DSD_PW_2019` and the greenhouse gas flows `DSD_GHG_PLC`, `DSD_GHG_PLC_P`). Re-check the cited figures by hand at the same time.

## Discarded sources

| Source                                                                                                 | Why not                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Meijer et al. 2021, _Science Advances_ (river emissions, "1000 rivers account for 80%")                | ⚠️ The article is CC BY-NC 4.0 and its data on Figshare (article 14515590) declares no license. OWID labels two of its indicators CC BY 4.0, but the origin does not support that. |
| Geyer et al. 2017, _Science Advances_ (production since 1950, "8.3 billion tonnes ever made")          | ⚠️ CC BY-NC 4.0. OWID's `global-plastics-production` chart mixes it with OECD data, so that chart is not used either: plastics use comes from the OECD alone (1990–2019).          |
| Jambeck et al. 2015, _Science_ (plastic waste and ocean inputs by coastal country, 2010)               | ⚠️ No open license (OWID records none)                                                                                                                                             |
| UN Comtrade (plastic waste trade, OWID `plastic-waste-trade`)                                          | ⚠️ UN Comtrade's own license agreement, not an open license                                                                                                                        |
| Ocean Conservancy International Coastal Cleanup data; brand audits                                     | ⚠️ No clear open license found                                                                                                                                                     |
| Lebreton et al. 2019 (OWID `microplastics-in-ocean`), Eriksen et al. 2014                              | Modelled to 2050 or a single 2013 estimate; superseded and outside the first version                                                                                               |
| World Bank What a Waste 3.0 (plastic share of municipal waste)                                         | ✅ CC BY 4.0, but already shown by `waste-recycling`                                                                                                                               |
| OECD `DSD_PL_2019@DF_PL_2019` (leakage by source: tyres, textiles and so on) and the polymer breakdown | Not fetched: the macro and micro totals needed come from `DSD_PL_P` and match it; the monthly check treats it as known-ignored and reports any other new plastics-family dataflow  |
| Eurostat plastic packaging waste (`env_waspac`)                                                        | ✅ CC BY 4.0, but EU only                                                                                                                                                          |
| NOAA Marine Debris Program (MDMAP surveys)                                                             | Public domain, but beach surveys in the United States only                                                                                                                         |
| Plastic Atlas (Heinrich Böll Foundation)                                                               | Infographics, not a dataset; license not verified                                                                                                                                  |

## Deferred: microplastics

Left out of the first version on purpose. Candidates for a later one:

| Source                                                                                          | Data                                                                                       | License                                                                                     |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Eriksen et al. 2023, _PLOS ONE_ 18(3): e0281596                                                 | ≈171 trillion particles (82–358) and ≈2.3 Mt afloat in 2019; surface time series 1979–2019 | CC BY 4.0 (PLOS ONE)                                                                        |
| NOAA NCEI Global Marine Microplastics Database (Nyadjro et al. 2023, _Scientific Data_ 10, 726) | In-situ sea surface and sediment concentrations, 1972 to the present, updated              | U.S. Government work; data.gov lists CC0. Confirm on the NCEI landing page before using it. |

Microplastics in the human body (blood, placenta, brain) are not planned: several of those studies are contested on method (Py-GC-MS interference, missing procedural blanks), and the page would not show figures that may not hold.
