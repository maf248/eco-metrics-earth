## ADDED Requirements

### Requirement: Products response carries attribution

Every successful response of the products endpoint SHALL carry `meta`, filtered or not. `meta.source` SHALL have `provider` `eco-metrics earth`, `sourceUrl` `https://eco-metrics.earth/`, `license` `Varies by source`, and `lastUpdated` with the date the data file last changed. `fetchedAt` SHALL be the same date, and `stale` SHALL be absent. Error responses SHALL NOT carry it.

#### Scenario: Attribution on every response

- **WHEN** the endpoint is requested without a filter, and with `?category=textiles`
- **THEN** both responses carry the same `meta`

#### Scenario: A data change forces a date review

- **GIVEN** a unit test that records the SHA-256 of the data file next to its date
- **WHEN** the file changes and the recorded hash does not
- **THEN** the test fails and asks to update the date

## MODIFIED Requirements

### Requirement: Products endpoint with optional category filter

`WaterFootprintController` (registered by `WaterFootprintModule`) SHALL expose `GET /api/v1/water-footprint/products` with an optional `category` query parameter. Valid values: `"food-beverages"`, `"textiles"`, `"technology"`, `"manufactured"`, `"digital-computing"`, `"vehicles"`, `"energy-extractives"` — mapped to `WaterFootprintCategory` via `waterFootprintCategorySlugMap`. Success responses SHALL use the `ApiResponse<WaterFootprintProduct[]>` shape with `meta` (`{ success: true, data: [...], status: 200, meta }`, see "Products response carries attribution"); an invalid slug SHALL produce `400 Bad Request` with `success: false` and an error message listing the valid slugs. The endpoint SHALL be documented in Swagger under the `'Water Footprint'` tag (`@ApiOperation`, `@ApiQuery`, `@ApiOkResponse`, `@ApiBadRequestResponse`).

#### Scenario: All products

- **GIVEN** the dataset contains 60 products
- **WHEN** a `GET` request is made to `/api/v1/water-footprint/products` with no query parameters
- **THEN** the response is `200` with `success: true` and `data` containing all 60 products

#### Scenario: Category filter

- **GIVEN** the dataset contains 5 Textiles products
- **WHEN** a `GET` request is made with `?category=textiles`
- **THEN** the response is `200` with `success: true` and `data` containing only products with `category: "Textiles"`

#### Scenario: Filter matching zero products

- **GIVEN** a category slug that is valid but matches zero products in the dataset
- **WHEN** a `GET` request is made with that `?category=` value
- **THEN** the response is `200` with `success: true` and `data` as an empty array `[]`

#### Scenario: Invalid category slug

- **GIVEN** any dataset
- **WHEN** a `GET` request is made with `?category=invalid-category`
- **THEN** the response is `400` with `success: false` and an error message listing the valid slugs

### Requirement: Citation year is parseable and fail-fast

Every dataset row's `source` SHALL contain exactly one four-digit publication year in parentheses (e.g. `(2018)`); that match of `\((\d{4})\)` is the citation's `publishedYear`. Every row's `sourceUrl` SHALL be a parseable absolute URL. `WaterFootprintService` SHALL validate this at construction and, when any row has zero or several year matches, or an unparsable `sourceUrl`, throw an `Error` naming the offending product and `source`, consistent with the existing fail-fast loader rules (a malformed dataset must stop the boot rather than serve a source with no date).

#### Scenario: Real dataset parses

- **WHEN** the service is constructed over the real dataset
- **THEN** every row has a parseable year and the 17 distinct citations resolve to a year

#### Scenario: Unparseable citation fails construction

- **GIVEN** a fixture dataset with a row whose `source` has no `(YYYY)`
- **WHEN** the service is constructed
- **THEN** it throws an `Error` naming that product and source
