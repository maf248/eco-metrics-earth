# Wildfires fixtures

Captured once, by hand, on 30 Dec 2026 from the exact URLs the services build (request header
`User-Agent: eco-metrics-earth-api (+https://github.com/maf248/eco-metrics-earth)`). They are never
refreshed inside a test, and no test reaches the network.

The CSVs were requested with `v=1&csvType=filtered&useColumnShortNames=true&tab=chart`, the full
`country` allowlist of `listCountryEntityCodes()` and the `time` range below, then trimmed to 14
entities: World, Spain, Portugal, Canada, United States, Brazil, Argentina, Australia, South Sudan,
Democratic Republic of Congo, Angola, Russia, American Samoa (reports 0 in every year) and Aland
Islands (in the area chart but not in the share chart). Rows are otherwise as returned.

- `annual-area-burnt-by-wildfires.csv`: `time=2012..2026`, column `area_ha`.
- `share-of-the-total-land-area-burnt-by-wildfires-each-year.csv`: `time=2012..2026`, column
  `share_area_ha`.
- `cumulative-area-burnt-by-wildfires-by-week.csv`: no `time`; the `year` of a row is the week
  (1 to 52) and there is one column per year. 2026 is blank after week 49.
- `annual-burned-area-by-landcover.csv`: `country=OWID_WRL`, `time=2002..2026`.
- `annual-carbon-dioxide-emissions.csv`: `time=2003..2026`, column `co2`.
- `<slug>.metadata.json`: `https://ourworldindata.org/grapher/<slug>.metadata.json`, trimmed to the
  fields that identify each column. The ids change every time the provider updates the data.
- `indicator-<id>-metadata.json`: `https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`
  of the id each service resolves, trimmed to the fields the API reads plus `origins`, and to the
  entities above.
