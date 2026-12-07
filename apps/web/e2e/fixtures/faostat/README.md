# FAOSTAT fixture

`Inputs_LandUse_E_All_Data_(Normalized).zip` is a trimmed copy of the real download, captured once on
6 Dec 2026 from
`https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip` (2,970,716
bytes, `Last-Modified: Fri, 02 Oct 2026 08:15:20 GMT`). The fixture server answers it under
`/faostat/` with that `Last-Modified` header (the API reads it as the date of the data), and `HEAD`
like `GET`. The query string is ignored. It is never refreshed inside a test and no test reaches the
network.

It is a real zip with the five inner files of the real one, which the API reads with its real zip
reader and parser. Nothing was typed by hand:

- `Inputs_LandUse_E_AreaCodes.csv`, `Inputs_LandUse_E_Elements.csv`, `Inputs_LandUse_E_Flags.csv` and
  `Inputs_LandUse_E_ItemCodes.csv` are the real files, byte for byte.
- `Inputs_LandUse_E_All_Data_(Normalized).csv` keeps the real header and, as returned (latin-1, every
  cell quoted, an empty trailing note), every row of the World (5000) and of the 233 countries the
  API maps (the current countries and territories of `faostat.areas.ts`) for the items
  `Planted Forest`, `Naturally regenerating forest` and `Forest land`, element `Area` only. 21,977
  rows of 421,850. The real thresholds of the API (100 countries, 30 World years) therefore hold with
  no test-only limit.

Real World values: planted 191,684.03 (1990) and 314,351.61 (2025) thousand hectares, naturally
regenerating 4,151,049.01 and 3,823,887.92.

## Recreating it

Download the real zip, read its data CSV as latin-1 and keep the lines whose area code is the World or
a mapped country, whose item is one of the three above and whose element is `Area`; write a new zip
(deflate, level 9) with the same five names, the four small files copied unchanged and the data CSV
re-encoded as latin-1 with the header and every line unchanged. No script is kept in the repository.
There is no Global Mangrove Watch fixture: the mangrove data is a file bundled with the API.
