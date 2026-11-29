# World Bank E2E fixtures

Threatened species by country, 2022. Captured once by hand on 28 Nov 2026 from
`https://api.worldbank.org/v2/country/all/indicator/<id>?format=json&per_page=500&date=2022`
(`meta.lastupdated` is `2026-11-11`). The E2E fixture server serves them under `/world-bank/` and the
API reads them with its real parser, allowlist and total rule. They are never refreshed inside a test.

| File           | Indicator        |
| -------------- | ---------------- |
| `mammals.json` | `EN.MAM.THRD.NO` |
| `birds.json`   | `EN.BIR.THRD.NO` |
| `fish.json`    | `EN.FSH.THRD.NO` |
| `plants.json`  | `EN.HPT.THRD.NO` |

`country-wld.json` is the capture of `https://api.worldbank.org/v2/country/WLD?format=json`, the URL of
the API health probe (`HEAD` answers like `GET`). Unedited.

Hand edits (and nothing else):

- Each indicator file is trimmed from 266 rows to 32: 27 countries and territories (United States, Brazil, China, India,
  Indonesia, Australia, Mexico, Colombia, Ecuador, Madagascar, Argentina, Spain, France, Germany, United
  Kingdom, Russian Federation, Canada, South Africa, Peru, Malaysia, Tanzania, New Zealand, Japan, Papua
  New Guinea, Philippines, Naoero, Tuvalu) and five rows the parser must drop: the aggregates
  `WLD` (all values `null`), `EUU` and `LCN`, `CHI` (Channel Islands, not in the
  allowlist) and `XKX` (Kosovo, all values `null` in 2022, so it is dropped as a country with no values).
  `meta.total` is set to the new row count; the rest of `meta` and every kept row are as returned.
- `fish.json`: the 2022 value of Tuvalu (`TUV`, 21 in the capture) is set to `null`. Tuvalu keeps its
  mammals, birds and plants values, so the page shows it under those measures and an em dash for its
  total, which exercises the rule "the total needs all four values".
