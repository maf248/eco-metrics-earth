# NSIDC Sea Ice Index E2E fixtures

Four files, captured once by hand on 2 Dec 2026 from `https://noaadata.apps.nsidc.org/NOAA/G02135/`
(`north/daily/data/` and `south/daily/data/`, request header
`User-Agent: eco-metrics-earth-api (+https://github.com/maf248/eco-metrics-earth)`). The E2E fixture server
serves them under `/nsidc/` and the API reads them with its real parser. They are never refreshed inside a
test.

- `N_seaice_extent_climatology_1981-2010_v4.0.csv` and `S_seaice_extent_climatology_1981-2010_v4.0.csv` are
  the whole files, with no edit.
- `N_seaice_extent_daily_v4.0.csv` and `S_seaice_extent_daily_v4.0.csv` are trimmed.

Hand edits to the two daily files (whole rows removed, nothing else, no value changed):

- Kept: the first rows of 1978; every row from 1 November 1987 to 31 January 1988, so the real gap (no
  rows from 3 December 1987 to 12 January 1988) is intact; the last 120 days, with the quoted source
  lists and the row with `Missing > 0` the source returned for 2026-10-17; the odd days of every
  September; days 1 and 15 of the other months; and three rows the page names: 2012-09-16 (the Arctic
  record low), 2023-02-21 (the Antarctic record low) and 2024-05-22 (a row with `Missing > 0`).
- What that does to the page: the source measured every other day until 1987, and the kept odd days
  miss the Septembers of 1981, 1983, 1984 and 1986 (their measured days are the even ones). Those
  Septembers have no mean, so the first comparison window of the Arctic key figure is 1979–1992 (ten
  Septembers with a mean), not the live 1979–1988, and the change is -35% (7.04 and 4.61 million km²)
  against the live -36%. The latest window is 2017–2026. The September means are of the kept days, not
  of the whole month, and the lowest and highest extents of years other than the latest and the record
  years are approximate. The page's numbers in E2E are the ones these rows give, not the live ones.
