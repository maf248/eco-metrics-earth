# NOAA Laboratory for Satellite Altimetry E2E fixture

`slr_sla_gbl_free_ref_90.csv` is a complete capture, taken once by hand on 21 Dec 2026 from
`https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/slr/slr_sla_gbl_free_ref_90.csv`. The E2E fixture server
serves it under `/noaa-lsa/` and the API reads it with its real parser. It is never refreshed inside a test.

- It has no hand edits: six header lines and 1,557 data rows (39 KB). It is not trimmed because the pace of the
  sea level rise needs ten complete years at each end of the record and its acceleration uses all of them.
- The five missions have values. "A mission without values is dropped" is covered by the API unit tests, whose
  fixture is trimmed.
- The file is frozen upstream: NOAA's data ends in February 2025 and the page derives its end-date note
  from the data, so the fixture keeps that end.
