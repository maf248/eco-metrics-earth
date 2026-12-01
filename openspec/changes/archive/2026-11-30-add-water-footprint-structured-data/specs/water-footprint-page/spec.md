## ADDED Requirements

### Requirement: The water-footprint page declares its Dataset

When the payload has `meta` and at least one product, the page SHALL server-render exactly one schema.org `Dataset` JSON-LD block, built from that payload.

#### Scenario: Dataset of the live page

- **WHEN** the raw HTML of `/water-footprint/` is fetched against the real BFF
- **THEN** it has one `Dataset` block with 17 sources and `dateModified` equal to `meta.source.lastUpdated`
- **AND** the block has no `license`, `temporalCoverage` or `spatialCoverage`

#### Scenario: No attribution or no products

- **GIVEN** a payload without `meta`, or with no products
- **WHEN** the page is rendered
- **THEN** it has no `Dataset` block and everything else renders as usual

### Requirement: Fields of the water footprint Dataset

The `Dataset` SHALL carry `name`, a `description` of 50 to 5000 characters with the number of products and the warning that values of different water types are not comparable, `keywords`, one `variableMeasured` (water footprint of the product, with the water types it is measured on), `creator` and `dateModified` from `meta`, and one `isBasedOn` `CreativeWork` per distinct cited publication (citation and URL, and its `publisher` when the product has one). It SHALL NOT carry `license`, `temporalCoverage` or `spatialCoverage`.

#### Scenario: One source per publication

- **GIVEN** several products that cite the same publication
- **WHEN** the Dataset is built
- **THEN** `isBasedOn` lists that publication once

### Requirement: The water-footprint page has section headings

When there are products, the page SHALL have two `<h2>`: "How to compare these values", above the comparability note, and "Water footprint by product", above the filters. The loading skeleton SHALL reserve their space.

#### Scenario: Headings

- **WHEN** `/water-footprint/` is loaded
- **THEN** its `<h2>` headings are "How to compare these values" and "Water footprint by product", in that order

## MODIFIED Requirements

### Requirement: The water-footprint page fetches the full product dataset server-side from the BFF

The `/water-footprint/` page (rendered through the `[category]` route segment) SHALL fetch `GET {API_BASE_URL}/water-footprint/products` — with **no** category query parameter — inside a Server Component, via a dedicated helper in `apps/web/src/lib/waterFootprint.ts`. The helper SHALL resolve with `{ products, meta? }` on success (the `WaterFootprintProduct[]` array and, when the response has it, its attribution) and SHALL throw when the data cannot be fetched (see "Fetch failures are retried and never rendered or cached"). A response without `meta`, or with a malformed one, SHALL NOT fail the read. The fetched payload SHALL be passed as props to the page content; filtering and sorting happen client-side and MUST NOT trigger additional requests.

#### Scenario: Healthy BFF

- **GIVEN** the BFF serves the 60-product dataset
- **WHEN** the page is generated or ISR-revalidated
- **THEN** the helper resolves with 60 products and their `meta`
- **THEN** the rendered HTML contains the product data (no client JavaScript required to see it)

#### Scenario: Full dataset fetched once

- **WHEN** the page is rendered and a user changes filters or sorting
- **THEN** no additional HTTP requests to the BFF are made — all interaction is client-side derivation over the prop array

### Requirement: Section-level source attribution on the water-footprint page

Below the product table (and its equivalents footnote), the water-footprint page SHALL render a section-level attribution note built with the shared `SourceAttribution` component. When some products have a `publisher`, the note SHALL read "Some values are republished by <publisher link> (<license>)", naming each distinct `publisher` of the products already fetched for the page (no additional BFF request, no constants in the web app), because not every row is republished. It SHALL always contain exactly one link to `/data-sources/` ("All data sources"). When no product has a publisher, that clause SHALL be left out. When the payload has `meta`, the note SHALL also read "Compiled by {provider}, updated {date}", with the date of `meta.source.lastUpdated` in a `<time>`. The page SHALL keep a single BFF fetch (`getWaterFootprint()`), with the existing retry and never-cached rules unchanged.

#### Scenario: Note names the publisher from the products

- **GIVEN** products where some rows have publisher `{ provider: 'Our World in Data', license: 'CC BY 4.0', sourceUrl: 'https://ourworldindata.org' }`
- **WHEN** the water-footprint content is rendered
- **THEN** below the table a note contains a link to `https://ourworldindata.org` named `Our World in Data`, the text `(CC BY 4.0)`, the lead-in "Some values are republished by", and a single link to `/data-sources/`

#### Scenario: Publishers deduplicated

- **GIVEN** many products that share the same publisher
- **WHEN** the note is rendered
- **THEN** each distinct publisher is named once

#### Scenario: No publisher on any product

- **GIVEN** products without a `publisher` and a payload without `meta`
- **WHEN** the content is rendered
- **THEN** the note shows only the link to `/data-sources/`

#### Scenario: Single BFF fetch

- **WHEN** the water-footprint page is generated
- **THEN** only the products endpoint is requested (no `/data-sources` request)

#### Scenario: E2E

- **WHEN** `/water-footprint/` is loaded against the real BFF
- **THEN** the page contains "Our World in Data", "CC BY 4.0" and a link to `/data-sources/` below the table

#### Scenario: Data date shown

- **GIVEN** a payload whose `meta.source.lastUpdated` is 30 Nov 2026
- **WHEN** the content is rendered
- **THEN** the note reads "Compiled by eco-metrics earth, updated" and that date
