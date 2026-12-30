# Tasks

Read first: `design.md`, `AGENTS.md` (including "Adding an OWID-backed category") and `docs/design-system.md`. Scope local test runs as in "Local test runs" of `AGENTS.md`.

## 1. Shared types and icons

- [x] 1.1 Add `WILDFIRES: 'wildfires'` after `DEFORESTATION` in `ECO_CATEGORIES` and create `packages/shared/src/lib/wildfires.ts` with the four payload types, exported from the root. Verify: the shared tests assert the order and pass.
- [x] 1.2 Move the burning tree to `WildfiresIcon` (own title id) and replace the drawing of `DeforestationIcon` with `assets/deforestation-icon.svg`, without `id` references. Register both in the barrel and `CATEGORY_ICONS`. Verify: the icon tests cover both, with and without `title`.
- [x] 1.3 Render both icons at 20, 28, 48 and 96 px on light and dark and look at the result. Verify: they match the approved drawing.
- [x] 1.4 Run the typecheck and the affected shared and web tests. Verify: green. Failures caused only by the missing page of the new category are listed and closed in group 4.

## 2. API

- [x] 2.1 Add `getGrapherIndicatorIds(slug)` to `OwidClient`, cached and with typed errors. Verify: unit tests for every scenario of "Current indicator ids of a chart".
- [x] 2.2 Capture once, from the exact URLs of the services, the five CSVs, their chart metadata and the indicator metadata for World, Spain, Canada, Brazil, Australia, South Sudan, DR Congo, a place that reports 0 and one with blanks. Record URLs, date and hand edits in the fixtures README. Verify: no test reaches the network.
- [x] 2.3 Create `apps/api/src/modules/wildfires/` with its constants, the GWIS and FAO origins (license checked again at the source) and a pure `lastCompleteYear` helper. Verify: unit tests for an update inside the year, after it ends and with two different dates.
- [x] 2.4 Implement the burned area and emissions services with pure builders. Verify: unit tests for the scenarios of both endpoints and of the incomplete year.
- [x] 2.5 Implement the year to date service: discover the yearly columns by pattern and build the current, previous, low and high curves. Verify: unit tests for its three scenarios, and a check that the full real payload is at most 300 KB of JSON (measured once by hand, result noted in the source doc).
- [x] 2.6 Implement the land cover service (World only). Verify: unit tests for its scenario and a missing column.
- [x] 2.7 Add the controller, the module and the `AppModule` import, documented with `@ApiOkResponse` and `@ApiBadGatewayResponse`. Verify: controller tests for `200`, stale `200` and `502` per endpoint, independence of the four, and one `owid` entry in the catalog.
- [x] 2.8 Run the typecheck and the affected API tests, then start the API and request the four endpoints against the real provider. Verify: the values match the table in `design.md` (or a newer update).

## 3. Web data and pure helpers

- [x] 3.1 Create `lib/wildfires.ts` with the four server-side reads and shape guards. Verify: unit tests with valid and malformed payloads.
- [x] 3.2 Create the key figures builder. Verify: unit tests for its scenarios, and that rising and falling payloads give the same wording.
- [x] 3.3 Create the map classes, ranking and map option, on the `heat` ramp. Verify: unit tests for class limits, zero against missing, sorting and aggregates left out.
- [x] 3.4 Create the option builders of the bars per year (area and CO2), the year so far (highlighted line, previous year, gray band, month labels, week tooltip) and what burns. Verify: unit tests for nulls, zero baseline, descriptions and tooltip text.
- [x] 3.5 Create the structured data builder. Verify: unit tests with all, some and no sections.
- [x] 3.6 Run the typecheck and the affected web tests. Verify: green.

## 4. Page

- [x] 4.1 Build `components/wildfires/`: key figures, the burned area explorer (map, slider, toggle, ranking, bars, shared selection), the year so far, what burns, CO2, methodology and the content component, with attribution in every section. Verify: component tests for the scenarios of `wildfires-page`.
- [x] 4.2 Register the category in `CATEGORY_PAGES`, `CATEGORY_SKELETONS`, the metadata, the title and `LIVE_CATEGORY_SUMMARIES`. Verify: registry, skeleton, metadata, sitemap and home tests pass with 13 categories.
- [x] 4.3 Add the related links on `wildfires` and `deforestation`. Verify: unit tests.
- [x] 4.4 Update the navigation, home and category snapshots after reading each diff. Verify: only the new item and the icon change.
- [x] 4.5 Record the conventions in `docs/design-system.md`. Verify: the five conventions of the spec are there.
- [x] 4.6 Run the app and review the page in light and dark, at 360 px and desktop, with World and a country selected. Verify: every sentence reads as a figure, no overflow, no console errors.
- [x] 4.7 Run the typecheck and the affected web tests. Verify: green.

## 5. E2E

- [x] 5.1 Add the fixtures and routes to the OWID fixture server and its README. Verify: the page renders offline.
- [x] 5.2 Write `e2e/wildfires.spec.ts`: key figures, map toggle and slider, ranking and shared selection, the year so far, what burns, CO2 selector, credits and tables. Tag as `@smoke` only render, overflow and interaction. Verify: green in `chromium-desktop`.
- [x] 5.3 Update the shared page lists and the axe, SEO, navigation, deforestation and data sources specs. Verify: those specs are green.

## 6. Docs

- [x] 6.1 Write `docs/data-sources/wildfires.md` and link it from the deforestation doc. Verify: license evidence, limits and discarded series are stated.
- [x] 6.2 Update `docs/architecture.md`, `AGENTS.md`, the READMEs and the Postman OWID collection. Verify: every list of categories, endpoints and fixtures includes wildfires.
- [x] 6.3 Update `ROADMAP.md`: 13 of 13 categories with data, wildfires out of the planned ones and out of the suggested order, icon note removed. Verify: no item ID is added or left with a gap.

## 7. Final gates

- [x] 7.1 Run, one after the other, `npm run lint`, `npm run typecheck`, `npm run build` and `npm run test` with coverage. Verify: zero errors and warnings.
- [x] 7.2 Run the full local E2E suite once (`npx nx e2e web --skipNxCache -- --trace=off`), because the shared navigation changes. Verify: green; a browser that cannot start locally is reported as not run.
- [x] 7.3 Run `npx openspec validate add-wildfires-module --no-interactive`. Verify: valid. With `--strict` the only warning allowed is the length of the existing requirement text in `static-category-pages`, copied whole on purpose.

## Workflow follow-up

- Reviewer audit against the specs, `AGENTS.md` and `docs/design-system.md`.
- Archive with `npx openspec archive add-wildfires-module --yes` at the closing checkpoint, then present the summary to the user and wait for approval before any commit or push.
