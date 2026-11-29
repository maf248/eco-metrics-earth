# GBIF E2E fixtures

The IUCN Red List checklist as published by IUCN on GBIF (dataset key
`19491596-35ae-4a91-9a98-85cf505f1bd3`, DOI 10.15468/0qnb58, CC BY 4.0). Captured once by hand on
28 Nov 2026 from the exact URLs the API requests, base URL `https://api.gbif.org/v1`. The E2E fixture
server serves them under `/gbif/` and the API reads them with its real parser. They are never
refreshed inside a test. The API test copies under
`apps/api/__tests__/endangered-species/fixtures/gbif/` are the same files.

| File           | URL                                                                         |
| -------------- | --------------------------------------------------------------------------- |
| `dataset.json` | `/dataset/<datasetKey>`                                                     |
| `overall.json` | `/species/search?datasetKey=<datasetKey>&rank=SPECIES&limit=0&facet=threat` |
| `<group>.json` | the overall URL plus `&highertaxonKey=<key>` (see the table below)          |

The answer to a search depends on its query string: the fixture server chooses the file by the sorted
set of `highertaxonKey` values (none means `overall.json`).

| File              | `highertaxonKey` values                                                  |
| ----------------- | ------------------------------------------------------------------------ |
| `mammals.json`    | 342421406                                                                |
| `birds.json`      | 342421683                                                                |
| `amphibians.json` | 342414348                                                                |
| `reptiles.json`   | 342414319                                                                |
| `fishes.json`     | 342414438, 342421497, 342414232, 342414159, 342422531 (five in one call) |
| `insects.json`    | 342427201                                                                |
| `plants.json`     | 342431004                                                                |
| `fungi.json`      | 342429468                                                                |

Hand edits: none (reformatted by Prettier only). The facet counts of `overall` (175,794), `reptiles`,
`insects` and `plants` add up to less than their `count` because the checklist lists a few species
with no Red List category.
