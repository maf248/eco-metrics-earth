# Proposal: Structured data, data date and headings for the water footprint page

## Why

Water footprint is the only live category without a `Dataset` in JSON-LD, without a date in the sitemap or on the page, and without any heading under its `<h1>`. The cause is in the API: its endpoint is the only category endpoint without `meta`.

## What Changes

- `GET /api/v1/water-footprint/products` adds `meta` (attribution and dates) to its successful responses. The change is additive: `data` stays the same.
- The page declares one `Dataset`, with each cited publication as a source, and no license, time range or place.
- The page shows the date of the data, and its sitemap entry gains `lastmod`.
- Two `<h2>` headings: "How to compare these values" and "Water footprint by product".
- A test forces the date to be reviewed when the data file changes.

## Impact

- Capabilities: `water-footprint-api-data`, `water-footprint-page`, `water-footprint-table`, `dataset-structured-data`, `category-page-registry`, `bff-fetch-helper`, `web-api-client`, `api-response-type`.
- The web accepts a payload without `meta`, so the API and the web can deploy in any order, and cached payloads stay valid.
- No change to the figures, the filters or the product list.
