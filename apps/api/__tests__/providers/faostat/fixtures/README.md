# FAOSTAT fixture

`Inputs_LandUse_E_All_Data_(Normalized).zip` is a trimmed copy of the real download, captured once
on 6 December 2026 from
`https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip` (2,970,716
bytes, `Last-Modified: Fri, 02 Oct 2026 08:15:20 GMT`, which the tests send as a header). It is never
refreshed inside a test and no test reaches the network.

It is a real zip with the five inner files of the real one. Nothing was typed by hand:

- `Inputs_LandUse_E_AreaCodes.csv`, `Inputs_LandUse_E_Elements.csv`, `Inputs_LandUse_E_Flags.csv`
  and `Inputs_LandUse_E_ItemCodes.csv` are the real files, byte for byte.
- `Inputs_LandUse_E_All_Data_(Normalized).csv` keeps the real header and, as returned (latin-1,
  every cell quoted, an empty trailing note), every row of the 17 areas below for the items
  `Planted Forest`, `Naturally regenerating forest`, `Forest land` (all elements: the area in
  `1000 ha`, but also the shares in `%` and the carbon stock in `million t`, which the parser must
  skip) and, as decoys, `Primary Forest` and `Country area` for the years that are a multiple of 10.
  3,905 rows of 421,850.

Areas kept: World (5000), Brazil, China (351), China, mainland (41), Indonesia, Russian Federation
(34 years instead of 36), India, United States of America, Nigeria, Nicaragua (blank values with
flag `L` for 2023 to 2025), Saint Pierre and Miquelon (planted forest in only 5 years), Cook
Islands, Afghanistan (no planted forest at all), Sudan (former), USSR, Africa and Least Developed
Countries.

Real World values: planted 191,684.03 (1990) and 314,351.61 (2025) thousand hectares, naturally
regenerating 4,151,049.01 and 3,823,887.92.

The fixture has far fewer than the 100 countries the real file must have, so the API tests inject a
lower `minCountries` through the `FAOSTAT_ZIP_LIMITS` token; one test runs it with the real
threshold and expects the failure.

## Recreating it

Download the real zip, extract its five files into a folder, then write a new zip (deflate, level 9)
with the same five names: the four small files copied unchanged and the data CSV filtered with
Python's `csv` module to the rows above (read as latin-1, header written unquoted, rows written with
`QUOTE_ALL` and the trailing `""` of the empty note cell removed so the line ends in a comma, as in
the real file). No script is kept in the repository.
