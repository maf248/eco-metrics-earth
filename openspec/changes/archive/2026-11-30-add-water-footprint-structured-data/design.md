# Design

## Attribution

The values come from 17 publications, so no upstream provider fits. `meta.source` names the site as the compiler: `provider` `eco-metrics earth`, `sourceUrl` `https://eco-metrics.earth/`, and `license` `Varies by source`. The constants live in `water-footprint.attribution.ts`, like the ones of waste. The shared types do not change.

The licensor that republishes a product (`publisher`, today only Our World in Data) is the `publisher` of its source in JSON-LD. The other publications have none recorded, so `publisher` becomes optional in `buildSourceWork`.

## Date

`lastUpdated` and `fetchedAt` are a constant: 30 Nov 2026, the last change to the data file. A unit test compares the SHA-256 of the file with a recorded value, so a data change fails until someone updates the hash and the date together. The date of a file on disk or of the deploy would change without the data changing.

## License

Our World in Data licenses 37 of the 60 values as CC BY 4.0. The licenses of the other publications are not recorded. Since the `Dataset` adds up the licenses of its sources, declaring that one would state it for all 60 values. The sources of this dataset therefore carry no license, and `Varies by source` is not a URL, so it is never emitted. Google recommends `license` but does not require it.

## Time and place

The products carry a publication year, not a data period, and several studies cover one country. `temporalCoverage` and `spatialCoverage` are left out, so both become optional in the shared builder. The default of `spatialCoverage` stays the world.

## Web read

`getWaterFootprintProducts` becomes `getWaterFootprint`, which resolves to `{ products, meta? }` through `fetchEnvelopeFromBff` without `requireMeta`. Without `meta` the page renders as it does today: no `Dataset`, no date and no `lastmod`. With `requireMeta`, a web deployed before the API would fail the whole page.

## Headings

The comparability note keeps its place above the table. The loading skeleton gains the same headings, so the layout does not move. `docs/design-system.md` applies (`<h2>` in `text-fg`, `text-xl font-semibold`) and records that each heading follows the alignment of its block.
