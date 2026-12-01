## ADDED Requirements

### Requirement: Water-footprint fetch built on the envelope helper

`getWaterFootprint()` SHALL be implemented on top of `fetchEnvelopeFromBff` without `requireMeta` (`path: '/water-footprint/products'`, `label: 'Water footprint data'`, guard `Array.isArray`), with the retry behavior and error message of the other reads, and SHALL resolve to `{ products, meta? }`. The final-failure log line is built from the helper's `label`: `Water footprint data fetch failed after 2 attempts` (log text is not a contract).

#### Scenario: Response without attribution

- **GIVEN** a successful response without `meta`
- **WHEN** `getWaterFootprint()` runs
- **THEN** it resolves with the products and no `meta`, after one request

#### Scenario: Error message

- **GIVEN** both attempts fail
- **WHEN** `getWaterFootprint()` runs
- **THEN** it rejects with `Water footprint data could not be fetched from the BFF`

## MODIFIED Requirements

### Requirement: Envelope variant exposing meta

`apps/web/src/lib/bffFetch.ts` SHALL export `fetchEnvelopeFromBff<T>({ path, label, isData, requireMeta? })` resolving with `{ data: T; meta?: ApiResponseMeta }`, applying exactly the request options, retry, failure and logging rules of `fetchFromBff`. When `requireMeta` is true, a payload whose `meta` lacks a `source` object with string `provider`, `license`, `sourceUrl` and `lastUpdated`, or a string `fetchedAt`, SHALL count as a failed attempt. `fetchFromBff` SHALL be implemented on top of `fetchEnvelopeFromBff` and return its `data`, with no change of behavior, signature, error message or log text for any existing caller.

#### Scenario: Meta is returned

- **GIVEN** the BFF responds `{ success: true, data: D, meta: { source: S, fetchedAt: F } }` and `isData(D)` is true
- **WHEN** `fetchEnvelopeFromBff` runs with `requireMeta: true`
- **THEN** it resolves with `{ data: D, meta: { source: S, fetchedAt: F } }` after one request

#### Scenario: Missing meta fails the attempt when required

- **GIVEN** the BFF responds `{ success: true, data: D }` to both attempts
- **WHEN** `fetchEnvelopeFromBff` runs with `requireMeta: true`
- **THEN** exactly 2 requests are made, one `console.error` is logged and `Error('<label> could not be fetched from the BFF')` is thrown

#### Scenario: Meta is optional by default

- **GIVEN** the BFF responds `{ success: true, data: D }`
- **WHEN** `fetchEnvelopeFromBff` runs without `requireMeta`
- **THEN** it resolves with `{ data: D, meta: undefined }`

#### Scenario: Existing callers are unaffected

- **WHEN** the `bffFetch`, `waterFootprint` and `dataSources` suites run
- **THEN** they pass

## REMOVED Requirements

### Requirement: Water-footprint fetch migrated without behavior change

**Reason**: The read now resolves to the products and their attribution, through the envelope helper.

**Migration**: See "Water-footprint fetch built on the envelope helper".
