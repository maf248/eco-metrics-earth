# Endangered Species

How many species are threatened or extinct, by group and by country, and how wildlife populations have changed since 1970. The page is fed by three providers, one endpoint each (`/api/v1/endangered-species/red-list`, `/living-planet-index` and `/threatened-by-country`), so an outage of one only takes its own block down.

## Providers in use

### 1. GBIF — the IUCN Red List checklist

- **URL:** `https://api.gbif.org/v1/` — docs: https://www.gbif.org/developer/summary
- **Dataset:** "The IUCN Red List of Threatened Species", published by IUCN itself on GBIF. Key `19491596-35ae-4a91-9a98-85cf505f1bd3`, DOI `10.15468/0qnb58`, page https://www.gbif.org/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3.
- **License:** ✅ CC BY 4.0, declared per dataset in the GBIF registry. The API checks it on every read (see "Licensing" below).
- **Auth / CORS / limits:** none required, called server-side only, no documented rate limit for reasonable use.
- **Update frequency:** the dataset follows the Red List releases (~2×/year). `pubDate` 2026-07-28, `modified` 2026-07-30 when verified; `modified` is the payload's `lastUpdated`.

| Field        | Details                         |
| ------------ | ------------------------------- |
| Base URL     | `https://api.gbif.org/v1`       |
| Environment  | `GBIF_BASE_URL`                 |
| Cache        | 24 h (`GBIF_CACHE_TTL_SECONDS`) |
| Snapshot key | `endangered-species-red-list`   |
| Health probe | `HEAD /dataset/<key>`           |
| Format       | JSON                            |

**The ten requests of one assembly** (concurrency bound 3, all-or-nothing):

1. `GET /dataset/<key>` — title, DOI, license, publication and modification dates.
2. `GET /species/search?datasetKey=<key>&rank=SPECIES&limit=0&facet=threat` — the overall counts per Red List category (the `THREAT` facet).
3. Eight group queries: the same URL plus one or more `highertaxonKey=<taxon key>` values (several values are ORed).

Only `rank=SPECIES` is counted, so subspecies and varieties never add to a number.

**Taxon keys** (usage keys of this checklist, constants in `gbif.constants.ts`; verified 2026-11-28):

| Group      | Taxon key(s)                                                                                                                                               | Assessed | CR + EN + VU | EX  | EW  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ | --- | --- |
| Mammals    | Mammalia `342421406`                                                                                                                                       | 6,054    | 1,372        | 96  | 1   |
| Birds      | Aves `342421683`                                                                                                                                           | 11,185   | 1,256        | 164 | 5   |
| Amphibians | Amphibia `342414348`                                                                                                                                       | 8,095    | 2,940        | 37  | 2   |
| Reptiles   | Reptilia `342414319`                                                                                                                                       | 10,370   | 1,865        | 31  | 2   |
| Fishes     | Actinopterygii `342414438`, Chondrichthyes `342421497`, Sarcopterygii `342414232`, Myxini `342414159`, Petromyzonti `342422531` (one request, five values) | 29,371   | 4,168        | 96  | 12  |
| Insects    | Insecta `342427201`                                                                                                                                        | 14,528   | 2,815        | 58  | 1   |
| Plants     | Plantae (kingdom) `342431004`                                                                                                                              | 78,323   | 30,262       | 145 | 47  |
| Fungi      | Fungi (kingdom) `342429468`                                                                                                                                | 1,351    | 412          | 0   | 0   |
| All        | (no `highertaxonKey`)                                                                                                                                      | 175,794  | 49,505       | 951 | 83  |

"Fishes" is the five classes the IUCN counts as fish. Plants are the whole kingdom, not only flowering plants. A facet entry that is absent means zero (fungi have no extinct species). Other animal classes (for example Arachnida, 1,057 assessed) are not shown: the page promises eight groups, not a full taxonomy.

**Assessed species.** "Assessed" is the sum of the eight category counts (175,794), that is the species that carry a Red List category. GBIF's `count` for the same query is 175,909 because 115 species of the checklist have no category; they are left out of every figure.

**Re-verification procedure.** After a Red List release, or when the page's stale notice appears for the Red List block, re-check the constants: for each row of the table run the group URL above (`curl -s 'https://api.gbif.org/v1/species/search?datasetKey=<key>&rank=SPECIES&limit=0&facet=threat&highertaxonKey=<taxon key>'`), confirm that the facet counts match the table's "Assessed" (give or take the new release), and resolve each key back to its name with `GET /species/<taxon key>`. GBIF can re-ingest a checklist and renumber its usage keys. The parser rejects empty or inconsistent responses (a group with no species, an unknown or missing status, over 1% of species without a category, groups that exceed the overall query in total or in one status), but **not** a key renumbered to another taxon of plausible size, so this check matters. A rejected response serves the last snapshot (a warning in the API logs, the stale notice after 7 days) or, without one, a `502` that reaches Sentry. There is no scheduled key check.

### 2. Our World in Data — Living Planet Index

- **Chart:** `https://ourworldindata.org/grapher/global-living-planet-index` (indicator `1324884`).
- **Producer and license:** World Wildlife Fund (WWF) and Zoological Society of London (ZSL), "Living Planet Index". Their data policy (2026, point 3) forbids reproducing the Living Planet Database for financial gain but allows the published trends, which is what the page shows, under **CC BY-SA 4.0**; OWID's metadata says CC BY 4.0, so the stricter license is declared. Never integrate the database download. Policy: https://www.livingplanetindex.org/documents/LPI_Data_Use_Policy_2026.pdf (checked 30 Nov 2026). Citation: "WWF (2026) Living Planet Report 2026 - The Science of Hope. WWF, Gland, Switzerland." The Living Planet Index is a WWF trademark: the page says its use does not imply endorsement by WWF or ZSL.
- **Data:** World and five regions (Africa, Asia and Pacific, Europe and Central Asia, Latin America and the Caribbean, North America), 1970-2022, 1970 = 1, with a confidence interval. The World was about 73% lower in 2022 (0.268).
- **Quirk:** three of the five regions have no OWID entity code. The client method `getGrapherNamedSeries` requests the entities by name (`country=World~Africa~Asia and Pacific~...`, names joined by `~`) and keeps rows by name; the service fails the section when any of the six is missing or misaligned.
- **Snapshot key:** `endangered-species-living-planet-index`. Update frequency: with each Living Planet Report (about every two years).

### 3. World Bank Open Data — threatened species by country

- **URL:** `https://api.worldbank.org/v2/country/all/indicator/<id>?format=json&per_page=500&date=2022` (no key). Environment `WORLD_BANK_BASE_URL`, cache 7 days (`WORLD_BANK_CACHE_TTL_SECONDS`), snapshot key `endangered-species-threatened-by-country`, health probe `HEAD /country/WLD?format=json`.
- **License:** CC BY 4.0: `License_Type` is "CC BY-4.0" in the metadata of the four series (`https://api.worldbank.org/v2/sources/2/series/<id>/metadata?format=json`, read 28 Nov 2026). The same metadata gives the sources, including "FishBase, date published: 2008" for fish.
- **Indicators:** `EN.MAM.THRD.NO` (mammals), `EN.BIR.THRD.NO` (birds), `EN.FSH.THRD.NO` (fish, from FishBase) and `EN.HPT.THRD.NO` (higher plants). Threatened means critically endangered, endangered or vulnerable; mammals exclude whales and porpoises. Producers: IUCN and UNEP-WCMC (Red List) and FishBase.
- **Years:** countries have values for 2018 and 2022 only (2017 has the world total alone; all years of the four indicators read 28 Nov 2026), so the page shows 2022 (`THREATENED_SPECIES_YEAR`) with a visible notice and no year slider. `meta.lastupdated` was 2026-11-11.
- **Parsing:** only countries are kept (the code must be in the shared ISO crosswalk, plus Kosovo as `OWID_KOS`); aggregates, regions, income groups and the `WLD` row are dropped, as is a country with all four values missing. The API serves reported counts; the web computes the total of a country as the sum of the four groups only when all four are reported.
- **Counts are not rates:** a large or species-rich country has more threatened species; the page never ranks countries as better or worse and shows no world total (the World Bank publishes none for 2022).

## The threatened shares

- **Page-wide:** the plain share of assessed species, 49,505 / 175,794 = 28.2%.
- **Per group:** the best estimate, `(CR + EN + VU) / (assessed - EX - DD)`, which assumes data-deficient species are as threatened as the rest. It is the formula in the `Statisticalconceptandmethodology` metadata of the four World Bank indicators (`https://api.worldbank.org/v2/sources/2/series/EN.MAM.THRD.NO/metadata?format=json`, read 28 Nov 2026). Checks: mammals 1,372 / 5,185 = 26.5%; plants 30,262 / 71,785 = 42.2%. Search results suggest current IUCN tables also add EW to the numerator; that page refuses automated reads, so it is not confirmed. The shares of mammals, birds, amphibians and reptiles agree with the published ones (26, 11, 41 and 21%) to within about half a point.

One pure function in the web (`lib/redListFigures.ts`) feeds the chart, the table and the tooltip; the API never serves a percentage. A zero denominator shows an em dash, never 0%.

**Coverage asterisk.** The 80% line follows Our World in Data, which shows the IUCN percentages only for groups with over 80% of their described species evaluated. Evaluated shares in 2025, from the OWID chart `share-of-species-evaluated-iucn` (used here only to set the rule, never republished on the page): birds 100%, amphibians 90.3%, mammals 88.6%, reptiles 82.9%; fishes 78.1%, plants 18.0%, insects 1.4%, fungi 0.8%. The last four carry an asterisk. Across all groups 7.9% of described species are evaluated, the basis of "a small share". Re-check the set with each Red List release.

## Licensing and residual risk

IUCN's general Red List Terms of Use forbid commercial use without written permission (the commercial route is IBAT). This dataset, however, is published by IUCN itself on GBIF under CC BY 4.0, and the license is declared per dataset in the GBIF registry. Decision: the dataset's license applies, and the attribution cites the GBIF dataset with its DOI and license, says that the counts and percentages are computed by eco-metrics earth and that the IUCN does not endorse the site (CC BY asks to indicate changes).

- **Residual risk:** a reading of the IUCN terms that overrides the dataset license. The project owner accepted it. It is mitigated by a license guard: the API reads the dataset record on every assembly and treats any license other than `http://creativecommons.org/licenses/by/4.0/legalcode` as a `ProviderDataError`, so if IUCN or GBIF relicense the dataset the section falls back to its last snapshot instead of publishing under a license that was not reviewed. Revisit if either changes its terms.
- The same reasoning, with the same residual risk, applies to the World Bank series (declared CC BY 4.0 although the source is IUCN and UNEP-WCMC, and FishBase for fish).
- The published Living Planet Index trends are CC BY-SA 4.0 by their producers' data policy (WWF and ZSL).

## Discarded sources

| Source                                                               | Why it is not used                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IUCN Red List API v4                                                 | Non-commercial only; the commercial route is IBAT (paid). Needs a token. GBIF's checklist gives the headline numbers keyless and under CC BY 4.0.                                                                                                                           |
| IUCN Red List Spatial Data Download                                  | Non-commercial only, free registration, bulk downloads only. Distribution polygons are outside this page.                                                                                                                                                                   |
| Protected Planet API / WDPA (UNEP-WCMC)                              | Non-commercial restrictions on the WDPA data; API key required.                                                                                                                                                                                                             |
| OWID's IUCN-derived charts (threatened species counts)               | Their license is "© IUCN" under the IUCN terms, with no CC BY declaration to rely on.                                                                                                                                                                                       |
| Red List Index (IUCN and BirdLife, via OWID or the UN SDG indicator) | No clear open license: BirdLife DataZone terms (§9) restrict the use of the data, the IUCN licenses it under its own terms and the UN version carries United Nations terms. A trend of overall extinction risk would be valuable, but not without a license that allows it. |
| GBIF occurrence records                                              | Not discarded as data (CC BY, keyless), but out of scope: this page needs counts per Red List category, not observed presence.                                                                                                                                              |

## Live verification (28 Nov 2026)

Checked once by hand against the live providers, outside the test suite:

- **GBIF:** every count of the taxon-key table above (`count`, facet sum, CR + EN + VU, EX and EW of the overall query and the eight groups, the fishes with five keys in one request) matches the design values exactly. Dataset record: license `http://creativecommons.org/licenses/by/4.0/legalcode`, DOI `10.15468/0qnb58`, `pubDate` 2026-07-28, `modified` 2026-07-30.
- **World Bank:** Brazil and Ecuador for 2022 — mammals 97 and 49, fish 360 and 99 — equal the committed fixtures; `lastupdated` 2026-11-11.
- **Living Planet Index:** the live CSV for the six entity names returns 53 rows (1970-2022) per entity, the three regions with an empty `code`, World 2022 = 0.26767933, and is byte-identical to the committed fixture.

No difference was found.
