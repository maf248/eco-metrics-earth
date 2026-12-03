# WGMS reference glacier E2E fixture

`mb_ref.csv` is the whole file, captured once by hand on 2 Dec 2026 from
`https://wgms.ch/data/faq/mb_ref.csv` (request header
`User-Agent: eco-metrics-earth-api (+https://github.com/maf248/eco-metrics-earth)`). The E2E fixture server
serves it under `/wgms/` and the API reads it with its real parser. It is never refreshed inside a test.

No hand edits: the file is kept as returned, so the figures the page derives from it (the cumulative change
since 1970 and the number of reference glaciers per year) are the real ones.
