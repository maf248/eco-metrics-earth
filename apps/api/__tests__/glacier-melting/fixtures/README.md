# Glacier melting fixtures

Captured once, by hand, on 2 Dec 2026 from the exact URLs the services use (request header
`User-Agent: eco-metrics-earth-api (+https://github.com/maf248/eco-metrics-earth)`). They are never
refreshed inside a test, and no test reaches the network.

## WGMS

`mb_ref.csv` comes from `https://wgms.ch/data/faq/mb_ref.csv` (the bare URL, with no `?db=`
parameter: the server answers with the same bytes). It is the whole file as returned (76 rows,
1950 to 2025, Fluctuations of Glaciers database 2026-02-10). No hand edits.

## NSIDC Sea Ice Index v4

The files come from `https://noaadata.apps.nsidc.org/NOAA/G02135/`:

- `N_seaice_extent_daily_v4.0.csv`: `north/daily/data/N_seaice_extent_daily_v4.0.csv`
- `S_seaice_extent_daily_v4.0.csv`: `south/daily/data/S_seaice_extent_daily_v4.0.csv`
- `N_seaice_extent_climatology_1981-2010_v4.0.csv`:
  `north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv`
- `S_seaice_extent_climatology_1981-2010_v4.0.csv`:
  `south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv`

The two climatology files are whole, as returned (366 rows each).

Hand edits of the two daily files: only whole rows were removed, no value was changed. The two
header lines and every kept row are verbatim. Kept years:

- 1978 (from 26 October) and 1979: the every-other-day years, with the quoted source list that
  contains commas. 1979 is complete and has the September the monthly file gives (7.05 million km2).
- November 1987 to January 1988: the gap between the rows of 1987-12-02 and 1988-01-13.
- 2012 (the Arctic record low, 3.34 million km2 on 2012-09-16), 2023 (the Antarctic record low,
  2023-02-21) and 2025 (the last complete year): complete years.
- 2026 up to its last row, 2026-12-01 (September 2026 averages 4.81 million km2), which includes a row with
  `Missing` above zero (Antarctic, 2026-10-17).
- The one row of 2024-05-22, with `Missing` above zero (Antarctic).

All other days are absent, so the years in between are not complete years in these files.
