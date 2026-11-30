# Air quality fixtures

Captured once, by hand, on 30 Nov 2026 from the URLs the services build. They are never refreshed
inside a test, and no test reaches the network. The E2E copies live in
`apps/web/e2e/fixtures/owid/`.

Both CSVs were requested with `v=1&csvType=filtered&useColumnShortNames=true&tab=chart`, the
`country` allowlist and the `time` range of the service, then trimmed to 25 entities: World, Africa
(must be left out), European Union (27), Kosovo and 21 countries and territories. Rows are otherwise
as returned.

- `outdoor-air-pollution-exposure.csv`: `https://ourworldindata.org/grapher/outdoor-air-pollution-exposure.csv`, 1998 to
  2024, column `population_weighted_pm25`.
- `long-run-air-pollution.csv`: `https://ourworldindata.org/grapher/long-run-air-pollution.csv`,
  1950 to 2022, trimmed to the four pollutant columns the API serves.
- `indicator-<id>-metadata.json`: captures of
  `https://api.ourworldindata.org/v1/indicators/<id>.metadata.json`, trimmed to the fields the API
  reads plus `origins`, and to the entities above. Ids: `1229362` (PM2.5, unit `µg/m³`) and
  `1013701` (sulfur dioxide emissions, unit `tonnes`).
