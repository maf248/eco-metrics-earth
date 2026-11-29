# Endangered species fixtures

Responses captured once, by hand, on 2026-11-28 from the exact URLs the API requests. No test
fetches them again. Nothing was edited by hand unless stated below.

## GBIF (`gbif/`)

`datasetKey` is `19491596-35ae-4a91-9a98-85cf505f1bd3` (The IUCN Red List of Threatened Species,
DOI 10.15468/0qnb58, CC BY 4.0). Base URL `https://api.gbif.org/v1`.

| File           | URL                                                                          |
| -------------- | ---------------------------------------------------------------------------- |
| `dataset.json` | `/dataset/<datasetKey>`                                                      |
| `overall.json` | `/species/search?datasetKey=<datasetKey>&rank=SPECIES&limit=0&facet=threat`  |
| `<group>.json` | the overall URL plus `&highertaxonKey=<key>` (one file per group, see below) |

Group files and taxon keys: `mammals` 342421406, `birds` 342421683, `amphibians` 342414348,
`reptiles` 342414319, `insects` 342427201, `plants` 342431004, `fungi` 342429468 and `fishes`
342414438, 342421497, 342414232, 342414159 and 342422531 in one request (five `highertaxonKey`
values).

Hand edits: none.

Note: the facet counts of `overall` (175,794), `reptiles` (10,370), `insects` (14,528) and `plants`
(78,323) add up to less than their `count` (175,909, 10,371, 14,531 and 78,425): the checklist lists
a few species with no Red List category, which no facet entry covers.

## World Bank (`world-bank/`)

Base URL `https://api.worldbank.org/v2`. One file per indicator, the full response of
`/country/all/indicator/<id>?format=json&per_page=500&date=2022`:

| File           | Indicator        |
| -------------- | ---------------- |
| `mammals.json` | `EN.MAM.THRD.NO` |
| `birds.json`   | `EN.BIR.THRD.NO` |
| `fish.json`    | `EN.FSH.THRD.NO` |
| `plants.json`  | `EN.HPT.THRD.NO` |

Hand edits: none. `meta.lastupdated` is `2026-11-11`.

## Living Planet Index (OWID)

| File                              | URL                                                                                                                                                                                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `living-planet-index.csv`         | `https://ourworldindata.org/grapher/global-living-planet-index.csv?v=1&csvType=filtered&useColumnShortNames=true&tab=chart&country=World~Africa~Asia and Pacific~Europe and Central Asia~Latin America and the Caribbean~North America` (names URL-encoded) |
| `indicator-1324884-metadata.json` | `https://api.ourworldindata.org/v1/indicators/1324884.metadata.json`                                                                                                                                                                                        |

Hand edits: none. Asia and Pacific, Europe and Central Asia and Latin America and the Caribbean
have an empty `code` column.
