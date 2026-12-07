# Design

Read first: `AGENTS.md` ("Adding an OWID-backed category", "Multi-provider categories use sectioned
pages", "Provider snapshots", "E2E never reaches live providers", Known Constraints),
`docs/design-system.md` (multi-provider pages, degraded states, chart rules, plastic pollution and
glacier melting conventions), and the archived changes `2026-12-03-add-glacier-melting-module`
and `2026-12-04-add-plastic-pollution-module` (bundled plus live sections, cited figures,
`FunnelStrip`, `RelatedCategoryLinks`).

## Context

Facts below were verified on 5 and 6 December 2026 with real requests (marked "verified"). Items
marked "to verify" are explicit implementation tasks.

| Data                                                                                     | Source                                                                                                                                                                                                    | Access                                                                                                                         | Rights                                                                                                                   |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Planted and naturally regenerating forest area, 1990 to 2025                             | FAOSTAT, domain "Land, Inputs and Sustainability: Land Use" (code RL; normalized bulk file `Inputs_LandUse_E_All_Data_(Normalized).zip`)                                                                  | `https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip`, 2.97 MB zip, 50 MB CSV inside; **live** | CC BY 4.0 under the FAO Statistical Database terms (no promotion of a commercial enterprise, no implied FAO endorsement) |
| Forest expansion, afforestation, deforestation by country and period (FRA 2025 table 1d) | OWID charts `annual-forest-expansion` (indicator 1129222, column `_1d_expansion`), `annual-afforestation` (1129224, `_1d_afforestation`), `annual-deforestation` (1129225, `_1d_deforestation`); **live** | `OwidClient`, `tab=chart`                                                                                                      | Same FAO terms; OWID metadata records `CC BY 4.0`                                                                        |
| Mangrove extent, gain and loss, restorable area, World and every country                 | Global Mangrove Watch (GMW v4.1.12, Zenodo record 21346457, 13 Jul 2026); **bundled**                                                                                                                     | Mangrove Atlas API (`https://mangrove-atlas-api.herokuapp.com/api/v2`, JSON, no key), run by a generator                       | CC BY 4.0; cite the Zenodo record page DOI                                                                               |
| Net tree cover change 2000 to 2020 by country                                            | Potapov et al. 2022 through GFW dataset `umd_adm0_net_tree_cover_change_from_height` v202503; **bundled**                                                                                                 | GFW Data API query, needs a free key, run once by a generator                                                                  | CC BY 4.0 (GFW metadata); credit "Accessed through Global Nature Watch"                                                  |
| Pledges, potential, sink, trees                                                          | Cited figures; **bundled**                                                                                                                                                                                | hand-maintained JSON                                                                                                           | per publication, see Decision 6                                                                                          |

Verified facts:

- **FAOSTAT zip.** HTTP 200 in 1.3 s, `Last-Modified: 2026-10-02`. CSV is latin-1, columns `Area Code,
Area Code (M49),Area,Item Code,Item,Element Code,Element,Year Code,Year,Unit,Value,Flag,Note`. The
  three items (`Planted Forest`, `Naturally regenerating forest`, `Forest land`), Element `Area`,
  unit `1000 ha`, years 1990 to 2025, 272 areas of which 182 have all three items in all 36 years.
  World 2025: planted 314,351.61, natural 3,823,887.92, forest 4,140,215.16 (thousand ha); 1990
  planted 191,684.03 (so +64.0%), natural 4,151,049.01. **Planted plus natural does not always
  equal forest land**: the relative difference reaches 4.3% for some areas, 0.05% for the World. The
  `AreaCodes` file has `Area Code,M49 Code,Area` with M49 written as `'004`; **China (code 351) has
  M49 `'159` and `China, mainland` (41) `'156`**, so M49 is not ISO 3166 numeric for China and cannot
  be used as the key alone. `Sudan (former)`, `Serbia and Montenegro`, `Yugoslav SFR`, `USSR` and
  the regional and income aggregates exist beside the current countries.
- **FAOSTAT measured parse (real file).** Zip 2.97 MB, CSV 49,969,452 bytes, `Last-Modified` 2 Oct
  2026, 0.35 to 0.58 s per parse, 221 entities, run under `--max-old-space-size=48` (resident memory
  about +30 MB). The real zip holds 5 inner files: the parser requires the two expected ones and
  ignores the rest.
- **GMW measured loads and data.** The backend serves about 3.5 requests a second; 10 sequential
  cold full loads: 30 countries (66 requests) median 13,152 ms, worst 25,903 ms; 10 countries (24
  requests) median 6,801 ms, worst 7,760 ms. In the real data `gain - loss` does not always equal
  `net_change` (1986 off by 98.44 km2, 2023 by 0.062), while `net_change` matches the year-over-year
  extent difference (Decision 4).
- **OWID FRA 1d.** Years present: 1990, 2000, 2010, 2015, 2020. Entities: 139, 140 and 151 (127, 128
  and 139 with an ISO code) in the three charts. World row 2015: expansion 7,020,040, deforestation
  9,473,750; 2020: 5,349,860 and 8,490,110 ha per year. The metadata states `timespan 1990-2020` and
  no period. The FAO press release (verified) reports global expansion 9.88 Mha per year in
  2000-2015 and 6.78 in 2015-2025, deforestation 10.9 (2015-2025) and 17.6 (1990-2000), net loss
  4.12 and 10.7: the OWID World row averages about 8.98 for deforestation, so it is the sum of the
  countries that reported, not the global estimate.
- **GMW.** `GET /widgets/habitat_extent?location_id=worldwide` answers 1985 to 2025 (`year`,
  `indicator`, `value` in km2); `net_change` answers `year`, `net_change`, `gain`, `loss` (km2);
  `restoration-potential` answers `data: { restoration_potential_score: 68, restorable_area:
818309.04 (ha), restorable_area_perc: 5.556, mangrove_area_extent: 14727416 }` and `metadata.year
[2020]`. About 0.5 s per request. `/locations` is 1.6 MB, 2.2 s, 3,130 entries: 1 `worldwide`, 128
  `country` (with `iso`, numeric `id`, UUID `location_id`) and 3,001 `wdpa`.
  **Finding: the `location_id` UUID of `/locations` is not the identifier the widgets accept for
  countries.** For Angola, Indonesia and Australia the UUID answers `400 undefined method location for
nil`; for Brazil it answers `200` **with another place's data** (0.54 km2 in 1985, against 10,605
  km2 with the numeric `id`). The numeric `id` works for the four countries tried and `location_id=BRA`
  fails. The identifier to use is therefore the numeric `id`, which is a database key of an
  undocumented API (see Risks).
- **Potapov dataset.** Metadata reachable without a key: `is_latest: false`, `is_mutable: false`,
  version `v202503`. The query needs `x-api-key`.
- **Cited FRA figures** (verified on the FAO press release): expansion 6.78 Mha per year 2015-2025
  and 9.88 in 2000-2015, deforestation 10.9 and 17.6 (1990-2000), net loss 4.12 and 10.7.
- **Crossref licenses of the cited papers** (verified 6 December 2026): Potapov et al. 2022 (doi
  10.3389/frsen.2022.856903) CC BY 4.0; Williams et al. 2024 (doi 10.1038/s41586-024-08106-4)
  **CC BY-NC-ND 4.0**; Harris et al. 2021 (doi 10.1038/s41558-020-00976-6), Lewis et al. 2019 (doi
  10.1038/d41586-019-01026-8) and Crowther et al. 2015 (doi 10.1038/nature14967) carry only the
  publisher's text-and-data-mining terms; Poorter et al. 2021 (doi 10.1126/science.abh3629) no license
  data. The primary UNEP report page answers `403` to automated requests, so its figures come from
  two independent secondary reports that agree (Decision 6).

## Decisions

### 1. Four endpoints, one per provider or kind

| Endpoint (`/api/v1/reforestation/...`) | Section                                             | Provider                             | Kind                                              |
| -------------------------------------- | --------------------------------------------------- | ------------------------------------ | ------------------------------------------------- |
| `forest-composition`                   | Planted vs natural                                  | FAOSTAT                              | live, snapshot `reforestation-forest-composition` |
| `forest-expansion`                     | Forest expansion by country                         | OWID (FAO FRA 2025)                  | live, snapshot `reforestation-forest-expansion`   |
| `restoration`                          | Pledges and potential, satellite view, closing line | bundled files                        | static, no `502`, never stale                     |
| `mangroves`                            | Mangroves                                           | Global Mangrove Watch (bundled file) | static, no `502`, never stale                     |

The names follow `forest-area`, `reference-glaciers`: the measure, not the provider. None takes
parameters. The unit of resilience is the section: one envelope, `meta.source`, snapshot and `502`
each for the live ones, one `ProviderPageState` per section, registered with `defineSectionedProviderCategoryPage`
(`composition`, `expansion`, `restoration`, `mangroves`). The `restoration` payload holds every
cited figure (the key figure sources, the Lewis and Crowther figures included) and the Potapov
dataset; the page reads its cited figures from that one state even where a section above uses them
(key figures strip, closing line), and shows the Lewis card inside the composition section only
when both states have data.

### 2. FAOSTAT: a zip read by a streaming reader, with a pinned library

**Decided (approved): add `fflate` 0.8.3 (MIT, no dependencies, exact version) to
`apps/api/package.json` only.** Node has no zip reader. Alternatives: a hand-written central
directory reader over `zlib.inflateRawSync` (about 60 lines of security-sensitive binary parsing we
would own, with zip-bomb limits to write ourselves); another library (`adm-zip`, `yauzl`,
`jszip` are larger or pull dependencies, or need streams and a file); or avoiding the zip with a
CSV (FAOSTAT publishes zips only, verified). `fflate` is small, widely used, pure JS (no native
build in the Alpine image), and its streaming `Unzip` + `UnzipInflate` lets us bound memory.

**Memory.** Cloud Run runs the API with 512 Mi. Inflating the 50 MB CSV into one buffer, decoding
it and splitting it would take about 150 to 250 MB at peak. The client therefore uses the streaming
API: the CSV is decoded chunk by chunk (`TextDecoder('latin1')`, `stream: true`), split into
lines, and a line is parsed only when it starts with one of the wanted `Item` names; only the
matching rows (about 61,000 of 700,000) are kept. Peak memory is the zip (3 MB), a chunk, and the
kept rows. The `AreaCodes` file (6 KB) is read the same way. Limits: the download must not exceed
10 MB, the inflated CSV 120 MB (both constants), and the zip must contain the two expected
file names (the other inner files are ignored) or the parser throws `ProviderDataError`. Measured on the real file (see Context): 0.35 to 0.58 s
per parse and about +30 MB resident under `--max-old-space-size=48`, inside the target.

**Client.** `OutboundHttpClient` gains `getBytes(url)` returning `{ body: Uint8Array,
lastModified?: string }` (same retries, timeout and `User-Agent`, size limit, no JSON). The
parsed result is cached for `FAOSTAT_CACHE_TTL_SECONDS` (default 604800, 3,600 to 2,592,000), like
`WgmsClient`. `lastUpdated` of the payload is the response `Last-Modified` (basis `provider`), or
the retrieval time (basis `retrieval`) when the header is absent.

**Area identity.** The key is the FAO **Area Code**, not M49 or the name. A constant
`FAOSTAT_AREA_TO_ISO3` in `faostat.constants.ts` maps the FAO area codes of the current countries
to ISO 3166-1 alpha-3 (generated once from the `AreaCodes` file against ISO 3166, then reviewed by
hand: `China` 351 to `CHN`, never `China, mainland` 41, and no `Sudan (former)`, `Serbia and
Montenegro`, `Yugoslav SFR`, `USSR` or aggregates), plus World (5000) to `OWID_WRL`. Rows of any
other area are dropped. A test checks that every ISO3 is in `listCountryEntityCodes()` and
`ISO3_TO_ISO2`, that no ISO3 appears twice, and that the real file's countries not in the map are
only aggregates and former states (printed, reviewed once). The country names are the site's, from
a table keyed by FAO area code (never the FAO names).

**Payload `forest-composition`** (`ForestCompositionData`): `startYear` 1990, `endYear` (latest year
with a value), `unit: 'hectares'`, `dataset { name: 'FAOSTAT Land, Inputs and Sustainability: Land Use', version }`
(`version` is the `Last-Modified` date, or the retrieval date), `origin`, and `entities` (World
first, then countries by name) with `planted` and `natural` year-aligned arrays in whole hectares
(`kha * 1000`, no decimals), `null` where the source has no value. A year counts only when **both**
values exist; otherwise both are `null`, so a stack never has one layer. About 180 entities x 36
years x 2 numbers, about 130 kB raw.

**Parser rules (`ProviderDataError`):** unexpected header; a unit other than `1000 ha` for the used
items; a non-finite value; duplicate (area, item, year); no World; fewer than 30 World years; the
World planted plus natural differing from the World forest land by more than 1% in any year; fewer
than 100 countries with data. The `Forest land` rows exist only for this check and for nothing else.
The **share** shown by the page is `planted / (planted + natural)` per entity and year, so it sums
to 100% even for the countries where the components do not add up to forest land (a note says the
share is of the two categories shown). Primary forest is never read.

**Derived by the web, not in the payload:** the planted growth since the first year with a value
(`planted[last] / planted[first] - 1`, World +64%), shares, Mha conversion.

### 3. OWID FRA 1d: three charts, periods not years

`ForestExpansionService` uses `OwidClient` with `tab: 'chart'`, an explicit country allowlist
(`listCountryEntityCodes()`, no OWID regions or the World row), the three columns above, the three
indicator metadata reads for the unit (`hectares per year`) and `updatedAt`, `registerCategory(
'reforestation', [FAO_FRA_ORIGIN])` and `recordProviderUpdate` after fresh results only, and
`ProviderSnapshotService.resolve('reforestation-forest-expansion', ...)`. `FAO_FRA_ORIGIN` moves from
`deforestation.constants.ts` to `common/origins/fao.ts` and both modules import it (no copy).

**Period assumption (verified 6 December 2026, below).** The five years are the start of the FRA 2025
reporting periods 1990-2000, 2000-2010, 2010-2015, 2015-2020, 2020-2025 (consistent with the FAO
figures above: an average of the 2015 and 2020 values reads as 2015-2025; the OWID metadata gives only
`timespan 1990-2020`). Before shipping, confirm it in the FRA platform documentation for table 1d (or
FAO metadata) and record the page in `docs/data-sources/reforestation.md`. The payload carries
**periods, not years**: `periods: [{ id: '1990-2000', startYear: 1990, endYear: 2000 }, ...]` built
from a constant keyed by the OWID year; an OWID year not in the constant is a `ProviderDataError`,
so a sixth period (for example 2025) fails loudly rather than being mislabeled. The page labels
"1990-2000", never "1990".

**Payload `forest-expansion`** (`ForestExpansionData`): `unit: 'hectares per year'`, `periods`,
`dataset`, `origin`, `entities` (countries only, by name; no World) with `expansion`,
`afforestation`, `deforestation` arrays of length `periods.length` in whole hectares per year,
`null` for a blank. Reported zero stays `0` (Brazil reports 0 expansion from 2010), never `null`.
The **natural expansion** is derived by the web as `expansion - afforestation`; when it would be
negative (the two come from separate reports) it is `null`, not clamped, and the table prints an
em dash. An entity needs at least one non-null `expansion` to be listed; the list has about 140
countries. A country with `expansion` but no `afforestation` is listed with its expansion shown as
one bar segment named "Expansion (split not reported)".

**Checks:** units, at least 100 countries, every period present for at least 50 countries, no OWID
aggregate, `expansion >= afforestation` is **not** a guard (the web handles it).

**The reporting-countries caveat.** The OWID World row is the sum of the countries that reported
that period (117 to 134), so it is neither requested nor shown. The section carries a note: "Only
countries that reported to FAO are listed, and each period has a different set. Some report zero
(Brazil reports no forest expansion from 2010); the numbers are shown as reported. For the global
total, see the FAO figures above." The rank is of reported values only.

### 4. Global Mangrove Watch: a bundled dataset, generated by a script

**Decided (6 December 2026, after a measurement): the mangrove data is bundled, not live.** The
Mangrove Atlas backend (`https://mangrove-atlas-api.herokuapp.com/api/v2`, an undocumented Heroku
app) serves about 3.5 requests a second. Full loads were measured as 10 sequential cold runs each:

| Countries | Requests | Median    | Worst     |
| --------- | -------- | --------- | --------- |
| 30        | 66       | 13,152 ms | 25,903 ms |
| 10        | 24       | 6,801 ms  | 7,760 ms  |

Both are over the 7 s load budget (`PROVIDER_LOAD_TIMEOUT_MS`), so a live country selector is not
reliable, and a snapshot could not be created by a load that never fits. The data is a satellite
product published once a year (GMW v4.1.12, Zenodo record 21346457, 13 Jul 2026, CC BY 4.0), so a
bundled file loses nothing but freshness it does not have, like the GlaMBIE glacier data.

**Generator.** `scripts/generate-mangroves-data.mjs` (`npm run data:mangroves -- --retrieved
YYYY-MM-DD`, no key needed) reads World and every country with data from the Mangrove Atlas API
and writes `apps/api/src/modules/reforestation/data/reforestation-mangroves.json`. The source
identity (base URL, dataset version `v4.1.12`, Zenodo record, DOI of the record page, license,
citation, credit text) is `scripts/lib/mangroves-source.mjs`; the pure transform is
`scripts/lib/mangroves-transform.mjs` (both with `.d.mts` and unit tests in
`apps/api/__tests__/scripts/` from fixtures captured once). The generator is polite: sequential or
concurrency at most 4, retries on 429 and 5xx. The widgets are requested by the numeric `id` of
`/locations` (matched by `iso`), never by the UUID (see Context). The citation uses the DOI of the
Zenodo record page; the Bunting et al. text is not assumed.

**Output.** `startYear` 1985, `endYear`, World first then every country with data by name, per
entity `extent`, `gain` and `loss` arrays (km2, two decimals, `null` for a missing year), the World
`restoration` (`year`, `restorableHectares`, `restorablePercent`, `potentialScore`, or `null`),
`retrieved` and `version`.

**Real-data finding and the net change rule.** In the real data `gain - loss` does not always equal
`net_change` (1986 is off by 98.44 km2, 2023 by 0.062 km2), while `net_change` matches the
year-over-year difference of the extent. So the net change is authoritative: it must match the
extent difference within tolerance. A year whose `gain - loss` differs from `net_change` by more
than 0.1 km2 gets `gain` and `loss` set to `null` for that entity, and more than 3 such years in
one entity fails the transform. The page derives the net change from the extent differences, never
from `gain - loss`.

**Transform rules (the old parser rules, now in the generator):** years unique, ascending and
contiguous from 1985 to the end year; the World extent in 2025 between 100,000 and 200,000 km2 (an
order-of-magnitude guard); **the sum of the country extents does not exceed the World extent by more
than 1% in any year** (catches a wrong identifier, as the Brazil UUID case); gain and loss in the
first year are 0; every number finite and gain, loss non-negative; the World restoration potential
is optional (`null` when empty). Pure functions, reproducible output.

**Endpoint.** `mangroves` serves the bundled file like `restoration`: no `502`, never stale, validated
at startup. The catalog lists GMW as a static dataset (`kind: 'dataset'`, one publication with the
year 2026, CC BY 4.0), not as a provider; the page `Dataset` still lists GMW as an open origin.

**Monthly source check.** `scripts/check-mangroves-source.mjs` and
`.github/workflows/mangrove-data-check.yml`, like the plastic and waste checks (monthly and manual,
`contents: read`, `issues: write`, never deploys or pushes): it reads the latest version of the GMW
concept record from the public Zenodo REST API (records endpoint; the concept record id is
recorded at implementation) and, when it differs from the recorded version, opens an issue
deduplicated by its exact title.

### 5. Bundled data

- `apps/api/src/modules/reforestation/data/reforestation-cited-figures.json`, hand-maintained and
  validated at boot (same pattern as `plastic-pollution-cited-figures.json`): every figure is a
  value with its year or period and an `origin { producer, title, url, license, notice, citation }`.
- `apps/api/src/modules/reforestation/data/reforestation-potapov.json`, generated by
  `scripts/generate-reforestation-data.mjs` (`npm run data:reforestation -- --retrieved
YYYY-MM-DD`). It reads `GFW_API_KEY` from the environment only (never in CI, never committed, not an app
  variable, not in `.env.example`; the generator errors with how to get a free key when it is
  missing and never prints the key). Agents never see the key: the user keeps a free key in a local
  file outside the repository and runs `GFW_API_KEY="$(cat <file>)" npm run data:reforestation --
--retrieved YYYY-MM-DD`. The source identity (dataset, version, license, citation, field names) is in
  `scripts/lib/reforestation-source.mjs`, the pure transform in
  `scripts/lib/reforestation-transform.mjs`, both with `.d.mts` and unit tests, the same shape as
  the glacier melting and plastic pollution generators.

**Potapov transform.** Queries the country rows of the dataset (verified 6 December 2026: one row
per country, values in hectares, `net = gain - loss`; if a country had only subnational rows they
would be summed per `gid_0`). Fields used: `gid_0`, `name_0`, `gid_1`, `extent_00`, `gain`, `loss`,
`net`.
The transform fails when: a country is missing its identifiers; `gid_0` is not a valid ISO3 of the
shared allowlist (dropped and printed, not failed, for territories); a number is not finite;
`net` differs from `gain - loss` by more than 0.5%; the global gain is not within 2% of 130.9 Mha (Potapov et al. 2022); the
global net is not below -100 Mha and within 2% of -100.6 Mha (the dataset total, v202503);
`netGainCountries` is not the recorded 43. `netGainCountries` counts the countries of the payload
with at least 100,000 ha of tree extent in 2000 (`MIN_BASELINE_HA`) and a positive net change.
**The WRI "36 countries" (28 Jun 2022, "net gain above 1%") is not used:** with that threshold the
public dataset gives 30 to 32 countries in every version (China, which WRI names, is at +0.96%), so
the figure cannot be reproduced. Generated run (6 December 2026): 247 countries, gain 130.85 Mha,
loss 231.42 Mha, net -100.57 Mha, 43 net-gain countries; 16 GADM codes without an ISO 3166 code
(disputed areas, Kosovo as `XKO`) are left out of the countries and kept in the totals. Output per country: `code`, `name`, `extent2000`, `gain`,
`loss`, `net` (hectares, whole), sorted by name, plus `globalGain`, `globalLoss`, `globalNet`,
`netGainCountries`.

**Payload `restoration`** (`RestorationData`): `fra` (expansion, deforestation, net loss per
period, from the cited FAO figures), `pledges` (documented hectares, countries, pledged hectares,
the largest country with its hectares, Bonn target hectares and year, report date; no regional,
marine or freshwater values), `potential` (Williams:
hectares, GtC with its range, share in the five countries), `carbon` (Harris: removals, emissions,
net sink, period, uncertainty), `recovery` (Poorter: percent, range, years), `plantations` (Lewis:
share of pledged area, share in Brazil, GtC compared), `trees` (Crowther: count, per person, decline
percent), `treeCoverChange` (the Potapov dataset), each with its origin (the Potapov origin from
the generated file). No computed field except what the cited source states.

### 6. Cited figures: values, licenses and the rule for non-open sources

Each figure is checked at the primary source at implementation (task) and its check date is
recorded in `docs/data-sources/reforestation.md`. What the research gives and what Crossref says:

| Figure                                             | Value                                                                                                                                                                                                                 | Source                                                                                                                                                                                | License found                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FRA 2025 global expansion, deforestation, net loss | 6.78 / 10.9 / 4.12 Mha per year 2015-2025 (9.88, 17.6 in 2000-2015 and 1990-2000; 10.7 net loss in the 1990s)                                                                                                         | FAO, Global Forest Resources Assessment 2025 (verified on the FAO release)                                                                                                            | Facts credited to FAO (Global Forest Resources Assessment 2025) with the FAO no-endorsement disclaimer; no text or figure reproduced. A task checks whether the FRA database gives the same global totals; it does not block                                                                                         |
| UNEP 2026 restoration                              | about 252 Mha under restoration in 149 countries; about 1,000 Mha committed (25% documented); China 127.4 Mha, the largest terrestrial area; published 29 Oct 2026, co-published by FAO, UNEP and the CBD Secretariat | UNEP/FAO/CBD, Restoration Progress Report: Nature's Comeback (https://www.unep.org/en/publications/report/restoration-progress-report-natures-comeback-scaling-ecosystem-restoration) | Primary page answers `403`. Values taken from Down To Earth (30 Oct 2026) and IANS/Morung Express (29 Oct 2026), only where both agree. Regional bars dropped (Asia 185 vs 192.2, Africa 33.7 vs 36.3) and marine and freshwater dropped (single source). A manual, non-blocking task confirms the totals in the PDF |
| Bonn Challenge target                              | 350 Mha by 2030                                                                                                                                                                                                       | IUCN                                                                                                                                                                                  | to verify, on bonnchallenge.org                                                                                                                                                                                                                                                                                      |
| Harris et al. 2021                                 | gross removals 15.6, gross emissions 8.1, net sink 7.6 GtCO2e per year, 2001-2019; removals uncertainty +/-49                                                                                                         | Nature Climate Change 11, 234-240, doi 10.1038/s41558-020-00976-6                                                                                                                     | publisher terms only (Crossref): not open                                                                                                                                                                                                                                                                            |
| Williams et al. 2024                               | 215 Mha, 23.4 GtC (21.1-25.7) over 30 years, 52% in Brazil, Indonesia, China, Mexico and Colombia                                                                                                                     | Nature 636, 131-137, doi 10.1038/s41586-024-08106-4                                                                                                                                   | **CC BY-NC-ND 4.0** (Crossref)                                                                                                                                                                                                                                                                                       |
| Poorter et al. 2021                                | 78% (33-100%) of old-growth attributes after 20 years                                                                                                                                                                 | Science 374, 1370-1376, doi 10.1126/science.abh3629                                                                                                                                   | none recorded                                                                                                                                                                                                                                                                                                        |
| Lewis et al. 2019                                  | 45% of pledged area to become commercial plantations; natural forests over 350 Mha about 42 GtC by 2100 vs about 16                                                                                                   | Nature comment, doi 10.1038/d41586-019-01026-8                                                                                                                                        | publisher terms only                                                                                                                                                                                                                                                                                                 |
| Crowther et al. 2015                               | 3.04 trillion trees, 422 per person, about 46% fewer since the start of human civilization                                                                                                                            | Nature 525, 201-205, doi 10.1038/nature14967                                                                                                                                          | publisher terms only                                                                                                                                                                                                                                                                                                 |

**Rule.** Only numbers, years and a full citation with DOI are used, shown as "figure cited from the
article, not modified"; no text, figure, table or map of a paper is reproduced. Where the license
is not an open one (everything above except Potapov and the FRA database), the origin's license is
recorded as the publisher's terms with the DOI URL, the catalog publication omits `license`, and
**the work is left out of the page's `Dataset` `isBasedOn` and out of its `license`**, so the page's
declared license is never degraded by a non-commercial or no-derivatives paper. The attribution is
still visible next to every figure (`OriginCredit`) and on `/data-sources/`. **Decided:** factual
figures with attribution are commercial-safe, so the cards of Williams, Harris, Poorter, Lewis and
Crowther and the UNEP and FAO figures stay under this rule.

### 7. Provider constants, publishers and catalog entries

- `FAOSTAT_PUBLISHER` (provider `FAOSTAT (Food and Agriculture Organization of the United Nations)`,
  license `CC BY 4.0` with the FAO terms URL `https://www.fao.org/contact-us/terms/db-terms-of-use/en`,
  source URL `https://www.fao.org/faostat/`) and `FAOSTAT_ORIGIN` (producer FAO, title `FAOSTAT:
Inputs, Land Use`, notice and citation in the format FAOSTAT's "Cite" text prescribes, **copied at
  implementation**, with the year in parentheses). Both carry the no-endorsement condition in
  the `disclaimer`. `GLOBAL_MANGROVE_WATCH_PUBLISHER` (publisher `Global Mangrove Watch`, license `CC BY 4.0`, source
  URL `https://www.globalmangrovewatch.org/`) only labels the static dataset and its origin (the
  Zenodo record page DOI and credit text in `mangroves-source.mjs`).
- `FaostatStatus` (id `faostat`) is a `@DataSourceContributor()` status class:
  `registerCategory`, `recordRetrieval`. There is no Global Mangrove Watch provider.
  OWID's entry gains `reforestation` and the FAO FRA origin (shared constant) through
  `registerCategory`, never a second `owid` entry.
- Static catalog entries (`kind: 'dataset'`): `reforestation-potapov` (publication with the Potapov
  citation, `publishedYear` 2022, `entryCount` the number of countries, CC BY 4.0) and
  `reforestation-cited-figures` (one publication per cited paper or report, each with its year in
  parentheses validated at construction, `license` only where open) and `reforestation-mangroves`
  (publication GMW with the year (2026), CC BY 4.0).
- Environment variables (all validated in `env-validation.schema.ts`, typed in `AppConfigService`,
  listed in `apps/api/.env.example` and the README tables, with the env-docs test passing):
  `FAOSTAT_BULK_BASE_URL` (default `https://bulks-faostat.fao.org/production`),
  `FAOSTAT_CACHE_TTL_SECONDS` (default 604800, 3,600 to 2,592,000). No deploy workflow change:
  the defaults apply. No Global Mangrove Watch variable exists.
- Health: `FaostatHealthIndicator` (`faostat`, `HEAD {base}/Inputs_LandUse_E_All_Data_(Normalized).zip`,
  verified to answer `200`) the only new indicator; eight providers in total.

### 8. The page

Order: intro, key figures strip, five blocks. Each of the four data sections is a `ProviderSection`
card with its own `<h2>` and provider state; a failed section renders nothing, an unavailable one
replaces its body. The closing line is a paragraph, not a card, from the `restoration` payload.

**Intro** (derived, never hard-coded numbers): "Forests expand where trees are planted or regrow,
and shrink where they are cleared. Official reports and satellites measure it differently, and this page
shows both." Static copy, no number.

**Key figures strip (4)**, each with a label, a value, one or two lines, a method line and its
source (`OceanKeyFigures` format); one derived from its own payload; a figure whose section has no
payload is left out; with none the strip is not rendered:

1. _Forest expansion vs deforestation_: **6.78 vs 10.9 Mha a year**, 2015-2025, FAO FRA 2025 (cited,
   `restoration` payload). Line: net loss 4.12 Mha a year.
2. _Planted forest since 1990_: **+64%**, from the World `planted` first and last year of the
   `forest-composition` payload (191.7 to 314.4 Mha, 1990 to 2025). Left out when the section has no
   payload, and when the World has fewer than two years.
3. _Restoration documented vs pledged_: **252 of about 1,000 Mha (25%)**, UNEP/FAO/CBD 2026 (cited).
4. _Forests' net carbon sink_: **7.6 GtCO2e a year**, 2001-2019 average, Harris et al. 2021 (cited),
   with the gross removals and emissions in the line and the method line naming the large
   uncertainty of the removals.

**Section 1, Planted vs natural.** First chart of the page, not deferred. A stacked area (the
energy sources chart pattern) 1990 to the last year: naturally regenerating at the bottom, planted on
top, from a zero baseline; first two categorical tokens (`chart-1` natural, `chart-2` planted: blue
and orange keep the adjacent-pair CVD margin recorded for the categorical palette). `MeasureToggle`
"Million hectares | % of forest" (`remount` through `chartKey`: the share view has a fixed 0 to 100
axis), `CountryCombobox` for the entities of this payload (World default, `describedBy`, label "Country or area for planted and natural forest"), a
`YearDataTable` (year, natural, planted, total, planted share; every year, values follow the
toggle's unit), text legend. Number format: Mha with 0 decimals from 100, 1 from 10, 2 from 1, 3
below 1; a country under 1 Mha is shown in thousand hectares (axis, tooltip, table) with the
chart remounting when the unit changes, as the deforestation explorer does. Under the chart: the
**Lewis et al. 2019 card** ("45% of the area pledged for restoration is set to become commercial
plantations; natural forests store far more carbon: about 42 GtC by 2100 against 16"), with
`OriginCredit`, from the `restoration` payload, left out when that section has none. A note says the
share is of the two categories shown; FAOSTAT's category definitions are in the data source doc.

**Section 2, Forest expansion by country.** `RenderWhenVisible`. Two blocks inside one card and one
provider state:
(a) **Ranking.** A `RegionSelect`-style native `<select>` "Period" (the five periods, latest first,
labeled "2020-2025"), and a horizontal bar chart (`EBarChart`) of the 15 countries with the largest
expansion in that period, stacked: afforestation and natural expansion (first two categorical
tokens, in this order, with a text legend; a country with an unsplit expansion shows one
"Expansion (split not reported)" segment from `chart-3`), values in Mha per year to two decimals
or thousand hectares per year under 1 Mha, a tooltip with each part, the total and the period, an
explicit `aria.label.description`, and a table of **all** countries of the period (`RowDataTable`
style ranking table with `SortHeader`, `aria-sort`, rank competition, em dash for null). The ranking
counts only countries with a value in the period. The tied rank rule is that of the plastic
ranking table.
(b) **One country across periods.** Its own `CountryCombobox` (the countries of this payload,
default: the first of the ranking of the latest period) and stacked columns (`LazyColumnEChart`) per
period: afforestation plus natural expansion, with that country's deforestation as a second
chart series: the expansion parts are stacked columns and the deforestation is a line with markers on
the same axis (same unit) in the `chart-8` red slot ("loss is warm"); legend
and tooltip name the series, the table (`RowDataTable` by period) carries every number and the
natural expansion derived. The two selectors are independent (the plastic leakage precedent).
Notes: the OWID caveat from Decision 3, the periods caveat ("Periods are five-year or ten-year
reporting periods of the FAO assessment; each is an annual average"), and "Expansion is not the
same as restoration: afforestation plants forest, natural expansion is forest that grows by itself
on abandoned land, and neither is the tree cover gain seen from satellites below." A sentence links
to `/deforestation/` for forest area, tree cover loss and net change. No world total.

**Section 3, Pledges and potential.** Static (bundled), `RenderWhenVisible` for its chart.
(a) **Progress bar** (new component `PledgeProgress`): a horizontal bar, 252 of about 1,000 Mha, the
filled part for the documented area, a marker (a thin vertical tick with a text label "Bonn
Challenge target: 350 Mha by 2030") at 350. Semantics: `role="meter"` with `aria-valuemin 0`,
`aria-valuemax` the pledged hectares, `aria-valuenow` the documented, `aria-valuetext` "252 million
hectares documented of about 1,000 million pledged (25%)", and visible text with the same
numbers; the marker is text too. Not animated. Tokens: `accent-solid` fill on `well` track, the
marker `fg`. (b) **One sentence under the meter**: "China alone reports 127.4 Mha, about half of the
documented area." No regional, marine or freshwater values (the sources disagree or are single).
(c) **Three cards** (Williams potential, Harris
fluxes, Poorter recovery), numbers with `OriginCredit` and the uncertainty stated: Harris's removals
carry +/-49 and the card says so. (d) **Satellite view** of Potapov: a ranking table of countries
by net tree cover change 2000-2020 (`SortHeader`, default sorted by net, largest gain first, a
`MeasureToggle` "All countries | Net gain only", defaulting to all), columns country, tree cover 2000, gain,
loss, net (signed, U+2212, with the unit and `lg` column hiding), diverging bars for the 15
largest gains and 15 largest losses (`EBarChart`, on existing divergent tokens, no new one:
`chart-div-2` for loss and `chart-div-6` for gain, both also
signed in the tooltip, axis and table). "Net gain only" uses the same definition and says so in its label
text. The sentence: "Satellites see 130.9 Mha of tree cover gain and a net loss of 100.6 Mha from
2000 to 2020; 43 countries with at least 100,000 ha of tree cover in 2000 gained more than they
lost. It measures any tree cover, plantations and regrowth included, so it does not match the FAO forest
figures above." (numbers from the payload). `DataTableDisclosure` for each chart's table.

**Section 4, Mangroves.** `RenderWhenVisible`. `CountryCombobox` (World plus every country in the payload, label
"Country or area for mangroves", only entities of this payload), a line chart of the extent
(km2, on a **data-following axis**: the extent moves about 0.3% in 40 years, so a
zero baseline would flatten it, so the axis follows the data and the subtitle says so, as the
deforestation explorer does, chart rule 12 exception recorded) and diverging yearly bars: gain
positive, loss negative on one zero axis (`chart-div-6`, `chart-div-2`), the net as text in the
tooltip, a `YearDataTable` (year, extent, gain, loss, net, signed with U+2212). The restorable
card (World only, always labeled "World"): 818,309 ha (818 thousand ha) restorable, 5.6% of the
mangrove area, score 68, year 2020, with the credit. The net change is derived from the extent differences, and a year with `null` gain and loss shows an em dash there.
Notes: GMW is a satellite classification with
its own accuracy; yearly gain and loss include year-to-year noise from the maps.

**Closing line:** "There are about 3.04 trillion trees on Earth, 422 per person, and their number has fallen
by about 46% since the start of human civilization (Crowther et al. 2015)", from the payload, with
the credit; not rendered when the `restoration` state has no payload.

**Related links.** `RelatedCategoryLinks` at the end: `deforestation` ("forest area, tree cover loss
and the net change by country") and `endangered-species` ("forests and the species that live in them"). `DeforestationContent` gains the reverse link to
`reforestation`.

**Provider freshness.** FAOSTAT and OWID FRA are annual: `freshness: { silentDays: 60, noticeDays:
400 }` for both (a stale snapshot is normal for months; the notice appears after about two months
of outage only when a snapshot older than that exists, and the data is hidden only after more than a
year). The bundled sections (`restoration`, `mangroves`) are always fresh and have no outage state.

**Sitemap data date.** `lastModified` is the latest of the sections' dates: FAOSTAT
`Last-Modified`, OWID `updatedAt`, the bundled `retrieved` dates (`restoration`, `mangroves`); the
`dataDate` of each is declared in the registry entry.

**One `Dataset` JSON-LD** from the sections that are shown (`buildMultiProviderDatasetJsonLd`):
temporal coverage the span of the shown sections, a `variableMeasured` per shown section, `isBasedOn`
the providers (FAOSTAT, OWID), the open origins (FAO FRA, Potapov, GMW) with their license
URLs, and **never the non-open cited works** (Decision 6). An unavailable or failed section
contributes nothing; with none present no `Dataset`.

### 9. Accessibility

Every chart has a table or text equivalent in a `DataTableDisclosure`; selectors and toggles are
labeled with distinct accessible names (two `CountryCombobox` plus the period select plus two
`MeasureToggle`s on one page: the labels differ and a hidden polite live region announces a
change); the progress meter has `role="meter"` and text; diverging bars are also signed and labeled;
the ranking highlights no row by color alone (the net-gain rows say "Net gain" in a text column
on `lg` and the sign carries it on small screens); every chart sets its own
`aria.label.description` and handles `null` (ECharts would print NaN); focus rings and 44 px
targets as the other pages; reduced motion: the progress bar and the charts do not animate when
`prefers-reduced-motion` is set (`animation: false` for the user preference, existing helper if
there is one, otherwise the builders read the media query once). Colors come only from tokens;
`designTokens.test.ts` stays green. axe runs on the page in both themes in `a11y.spec.ts`.

### 10. SEO and metadata

- `<title>` override: **"Reforestation Data by Country"** (29 characters, 49 with the site suffix).
  The requested title "Reforestation Data by Country: Forest Expansion & Restoration" is 61
  characters (81 with the suffix) and breaks the existing rule "category titles fit a search result"
  (at most 60 with the suffix). `<h1>` and the navigation label stay "Reforestation". **Open
  question:** keep the rule and accept the short title, or raise it to a different limit.
- Meta description (152 characters, between 110 and 160, unique, names the sources): "Reforestation
  data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves.
  Data from FAO, Our World in Data and GMW."
- Home card summary (115 characters, at most 120): "How much forest is planted, which countries expand theirs,
  how far restoration pledges got, and how mangroves fare."
- Removal of `noindex` and the sitemap entry come from `CATEGORY_SKELETONS['reforestation']` and
  `isLiveCategory`, with no other change. A `BreadcrumbList` follows (live categories only).
- Social card: `/reforestation/og-image.png` already exists and stays.

### 11. A site with no placeholder

With `reforestation` live, no `ECO_CATEGORIES` slug lacks a registry entry, which has three effects.

1. **`generateStaticParams`** would return `[]`, which Next with Cache Components rejects at build
   ("must return at least one param"). Next documents the fix: a placeholder param handled with
   `notFound()`. `generateStaticParams` returns the slugs without a registry entry and, when there is
   none, `[{ category: PRERENDER_FALLBACK_SLUG }]` (a constant `__fallback__`, not an `EcoCategory`).
   The page already calls `notFound()` for any slug that is not an `EcoCategory`, so the
   prerendered `__fallback__` is a 404 shell; the rewrite for unknown slugs is built from
   `ECO_CATEGORIES` and never routes real requests there, and the sitemap and links never
   mention it. The build still never depends on the BFF. **Alternatives rejected:** returning a live
   slug (the build would call the BFF and fail when the API is down, which the current design
   avoids on purpose); removing the export (leaves ISR, which `ensureStatic = 'navigation'`
   requires). **Decided (approved).**
2. **Tests that used `reforestation` as the placeholder** (`[category]/page.test.tsx`,
   `categoryPages.test.tsx`, `categoryMetadata.test.ts`, `liveCategories.test.ts`,
   `CategoryDataSkeleton.test.tsx`, `NavigationContent.test.tsx`, `RelatedCategoryLinks.test.tsx`,
   `slugToTitle.test.ts` if it names it) use a test double: a mocked registry and skeleton record that
   omit one category, so the placeholder rendering, `noindex`, the skeleton-free pending state and
   `getCategoryLastModified` stay covered. No production code gains a flag for it.
3. **E2E specs** (`category-navigation.spec.ts`, `seo.spec.ts`, `a11y.spec.ts`,
   `security-headers.spec.ts`, `utils/pages.ts`) cannot reach a placeholder any more. The checks
   about a placeholder (the "coming soon" text, `noindex`, no skeleton on the way to it, no JSON-LD)
   are removed from E2E and left to the unit tests of (2); everything that used `/reforestation/`
   as "a category page" keeps using it, now live (the readiness URL stays `/reforestation/`, which
   is still a category page whose response needs the API). The "Playwright readiness" and "warm-up"
   specs need no change. `chart-foundation`'s "other routes do not load ECharts" example becomes
   `/privacy/`.

### 12. E2E

New routes on the fixture server: `/faostat/Inputs_LandUse_E_All_Data_(Normalized).zip` (a trimmed
real zip with the same two inner file names and the 3 items for World and about 12 countries, the
real header, `Last-Modified` header kept; committed binary, with a README of the capture date, the
URL and the hand edits, and a script-free way to recreate it) (`HEAD` like `GET`). The mangrove data is
the bundled file, so there is no GMW route. The API starts with `FAOSTAT_BULK_BASE_URL` pointing at
the server (`api-env.ts`, `run-dev-servers.ts`). The OWID fixtures gain the three FRA CSVs and three
indicator metadata files (the capture of the real responses, trimmed to the World-less country
set the page needs, about 20 countries including Brazil with 0 expansion, a country with only
expansion, and countries that appear in only some periods).

### Verifications recorded at implementation (6 December 2026)

- **FRA 1d periods: confirmed.** The FAO FRA 2025 bulk download
  (`https://fra-data.fao.org/api/file/bulk-download?assessmentName=fra&cycleName=2025&countryIso=WO`)
  has `Intervals_variables/1d_*` files whose `year` column is the period (`1990-2000`, `2000-2010`,
  `2010-2015`, `2015-2020`, `2020-2025`; its README lists the same five intervals, in 1000 ha per
  year). Brazil matches OWID year for year (OWID 1990, 2000, 2010, 2015, 2020 = periods 1 to 5;
  deforestation 6,433,770 / 5,023,190 / 1,915,700 / 2,628,410 / 3,256,050 ha, expansion 0 from
  2010-2015). Algeria matches in four periods; FAO revised its 2020-2025 values after the OWID
  snapshot of 5 Dec 2025 (OWID 8,000 / 8,670, FAO now 9,070 / 9,740 ha per year): OWID is a
  snapshot, so figures can lag the FAO platform.
- **FAOSTAT citation.** The FAO database terms (https://www.fao.org/contact-us/terms/db-terms-of-use/en)
  prescribe: `FAO. [YYYY (year of last update)]. [Name of database: Name of dataset]. [Accessed on
DD Month YYYY]. [URL] Licence: CC-BY-4.0.` and the no-endorsement clause; `FAOSTAT_ORIGIN` follows
  it (year 2026 = the zip's `Last-Modified`). The JavaScript "Cite" widget of FAOSTAT cannot be read
  without a browser; the terms text is the verified source.
- **Cited figures checked at the source (6 Dec 2026):** Harris (text of the article), Williams,
  Poorter and Crowther (abstracts via Europe PMC; the 422 per person on Nature's news item
  "Trillions of trees"), Lewis (45% of 75 commitments, 42 and 16 Pg C: the accepted manuscript on
  White Rose, the Nature page is paywalled), Bonn Challenge (bonnchallenge.org/about: "350 million
  hectares by 2030"). FAO FRA values from the FAO release (via the search summary), UNEP values as
  decided (the primary page answers 403).

## Alternatives considered

- **GMW live (World and countries).** Rejected after the measurement of Decision 4: 30 countries
  take a median of 13 s (worst 26 s) and 10 countries 6.8 s (worst 7.8 s), over the 7 s budget.
- **World live and countries bundled.** Rejected: two vintages in one section, and an undocumented
  host in production for the World part alone.
- **Per-country on-demand requests from the browser or a route handler.** Rejected: it breaks the
  server-rendered, no-client-fetch pattern, the table equivalent and the snapshot policy.
- **Hand-written zip reader**, **`adm-zip`/`jszip`**. Rejected (Decision 2).
- **OWID World row for FRA 1d, or summing the countries ourselves as "world".** Rejected: it is
  the reporters only and would look like a global number.
- **Using FAOSTAT `Forest land` as the stack total.** Rejected: planted plus natural does not equal
  it for some countries; the two shown categories are the whole of the chart.
- **A reforestation map of expansion.** Not requested (Non-Goals).
- **Bastin et al. 2019 restoration potential** (0.9 bn ha): contested in published comments and
  roughly five times overestimated; replaced by Williams et al. 2024.

## Decisions confirmed (6 December 2026)

1. `fflate` 0.8.3, exact version, in `apps/api` only (Decision 2).
2. GMW is a bundled dataset (World and every country with data), generated by a script after the
   load measurements (Decision 4); the live allowlist is withdrawn.
3. Title "Reforestation Data by Country" is final (Decision 10).
4. Cited non-open papers and the UNEP/FAO figures stay under the cited-figures rule (Decision 6).
5. The `__fallback__` static param (Decision 11).
6. FRA 2025 global figures are cited as facts credited to FAO with the no-endorsement disclaimer.
7. The GFW key is never seen by agents; the user supplies it from a local file (Decision 5).
8. UNEP figures: only the values both secondary reports agree on; regional, marine and freshwater
   values dropped (Decision 6).
9. The net-gain count is computed from the dataset (at least 100,000 ha in 2000 and a positive net
   change, 43 countries); the WRI "36 countries" cannot be reproduced and is not used (Decision 5).

## Risks

- **GMW generator host undocumented.** The Mangrove Atlas backend may move, change identifiers or
  throttle. It is only used by the generator, run by hand: the transform checks the sum of the
  countries against the World, and the monthly Zenodo check reports a new version.
- **GMW gain and loss.** They do not always match the net change; the rule of Decision 4 nulls the
  years and fails over three per entity.
- **FRA 1d periods.** The year-to-period mapping is an assumption until confirmed; a new OWID year
  fails the build of the payload rather than mislabeling.
- **FAOSTAT parse time and memory** against the 7 s budget and 512 Mi: the streaming reader and a
  measurement task; the cache TTL (7 days) means the cost is paid rarely and the `Last-Modified` of
  the zip stays stable.
- **FAOSTAT layout or file name change.** Strict header and file-name checks, snapshot, `HEAD`
  indicator.
- **FAO terms.** No endorsement and no promotion of a commercial enterprise: the disclaimer is
  shown with the credit; the page never uses the FAO name or logo as an endorsement.
- **UNEP figures from secondary sources.** The primary page refuses automated access; the totals
  are confirmed by hand in the PDF (non-blocking task) and the page credits the report itself.
- **Potapov field semantics.** Units, the country-row selection and `net = gain - loss` are checked
  by the transform; a mismatch stops the generator.
- **Cited figures age.** They are constants with a year; the data source doc records the check
  date, and the page shows the year of each figure.
- **Fixture size.** The trimmed zip is a binary in git (about 10 to 20 KB); the README says how it
  was made.
- **Blast radius of the no-placeholder change** on tests and specs: listed in `tasks.md` section 10
  and the `Modified Capabilities`; the full E2E suite runs once at the end.
