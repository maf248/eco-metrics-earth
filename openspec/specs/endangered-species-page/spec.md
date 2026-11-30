# endangered-species-page Specification

## Purpose

Defines the `/endangered-species/` page: its sections, figures, charts, tables, provider states, credits and metadata.

## Requirements

### Requirement: The page loads its provider sections in parallel, server-side

`/endangered-species/` SHALL be registered in `CATEGORY_PAGES` through `defineSectionedProviderCategoryPage` with three sections that load concurrently on the server: `redList` (GBIF, `GET /api/v1/endangered-species/red-list`), `livingPlanetIndex` (Our World in Data) and `threatenedByCountry` (World Bank Open Data). Each SHALL have its own provider name and shape guard. The Living Planet Index and country sections SHALL be rendered through `ProviderBackedContent`; the GBIF section SHALL use the same states, with the stale notice under its "Key figures" heading. The page SHALL contain no `<Suspense>` or `loading.tsx` around its data. A section whose read fails for another reason than a provider outage SHALL resolve to `failed`, be reported to Sentry at most once per section every 6 hours and render nothing; only when every section fails SHALL the load throw.

#### Scenario: Three concurrent reads

- **GIVEN** the registry entry
- **WHEN** the page is loaded
- **THEN** the three BFF reads start together and the page renders the five blocks below from their results

#### Scenario: Payload guards reject a malformed payload

- **GIVEN** a red list payload with seven groups, or a negative count
- **WHEN** it is read
- **THEN** the shape guard fails and the section is handled as a failed read, not rendered with partial data

#### Scenario: Registry and skeleton stay in sync

- **WHEN** the registry/skeleton test runs
- **THEN** `endangered-species` is in `CATEGORY_PAGES` and `CATEGORY_SKELETONS`

### Requirement: Page order, headings and per-section states

The page SHALL show, after the category header and one introductory sentence, these blocks in this order, each a card with its own `<h2>`: key figures, IUCN Red List categories, species groups (all fed by the `redList` payload), Living Planet Index (`livingPlanetIndex`) and Threatened species by country (`threatenedByCountry`). The stale notice of a section SHALL sit directly under that section's heading, above its body; for the three GBIF blocks it SHALL appear once, under the first block's heading. The unavailable state of a section SHALL replace its body under its heading; for the GBIF blocks it SHALL be one `DataUnavailable` under a single `<h2>` "IUCN Red List" in place of the three blocks. A section that is unavailable SHALL contribute no figure, no table and nothing to the JSON-LD.

#### Scenario: Order and headings when healthy

- **GIVEN** all three payloads fresh
- **WHEN** the page is rendered
- **THEN** the `<h2>` texts in document order are "Key figures", "IUCN Red List categories", "Species groups", "Living Planet Index" and "Threatened species by country"
- **AND** no stale notice and no unavailable state is shown

#### Scenario: GBIF unavailable

- **GIVEN** the `redList` section unavailable and the other two fresh
- **WHEN** the page is rendered
- **THEN** one `DataUnavailable` is shown under an `<h2>` "IUCN Red List", the three GBIF blocks are not rendered, and the Living Planet Index and the map render normally

#### Scenario: World Bank unavailable

- **GIVEN** the `threatenedByCountry` section unavailable
- **WHEN** the page is rendered
- **THEN** only the map block shows `DataUnavailable` under its heading and the other four blocks render

#### Scenario: OWID stale for 10 days

- **GIVEN** the Living Planet Index served from a snapshot fetched 10 days ago
- **WHEN** the page is rendered
- **THEN** the stale notice appears under the "Living Planet Index" heading only, with the provider name and date

#### Scenario: GBIF stale notice once

- **GIVEN** the red list served from a snapshot fetched 10 days ago
- **WHEN** the page is rendered
- **THEN** one stale notice appears, under the "Key figures" heading, and none under the other two GBIF headings

#### Scenario: Every section unavailable or failed

- **GIVEN** every section's read failing for a reason other than a provider outage
- **WHEN** the page is loaded
- **THEN** the load throws and the category error state is shown

### Requirement: Key figures state the Red List totals in full numbers

The key figures SHALL be server-rendered text derived from the shown red list payload with fixed `en-US` formatting: species assessed (the sum of the eight counts, with the threatened share of that sum under it), threatened (CR + EN + VU), extinct (EX) and extinct in the wild (EW), every number written in full with a thousands separator (for example `175,794`, `49,505`), never abbreviated. Under the figures a note SHALL say that the counts cover species the IUCN has assessed, which is a small share of all described species. The figures SHALL name the publication date of the checklist.

#### Scenario: Figures from the captured payload

- **GIVEN** the fixture payload
- **WHEN** the key figures are rendered
- **THEN** they read `175,794` assessed, `49,505` threatened, `951` extinct and `83` extinct in the wild
- **AND** the assessed figure shows `28.2% of them are threatened` (49,505 of 175,794)

#### Scenario: Percentage formula

- **GIVEN** counts LC 91,517, NT 10,701, VU 18,186, EN 20,372, CR 10,947, EW 83, EX 951, DD 23,037
- **WHEN** the percentage is computed
- **THEN** it is (CR + EN + VU) / (assessed - EX - DD) = 49,505 / 151,806, formatted `32.6%` (a check of the function: the page shows it per group only)

#### Scenario: Zero denominator

- **GIVEN** a group whose assessed species are all EX or DD
- **WHEN** the percentage is computed
- **THEN** it is `null` and is shown as an em dash, never `0%`

#### Scenario: No abbreviation

- **WHEN** any key figure is read
- **THEN** it contains no "k", "M" or "K" suffix and uses a comma as the thousands separator

#### Scenario: Readable without JavaScript

- **WHEN** the server-rendered HTML is read
- **THEN** the four figures and both notes are in the document

### Requirement: The IUCN category breakdown is a donut with a full legend

The "IUCN Red List categories" block SHALL draw a donut of the eight categories in the fixed order LC, NT, VU, EN, CR, EW, EX and DD with the `iucnCategory` palette, DD in the neutral token, labels hidden, slices hoverable, gaps between slices, and a minimum slice angle so the smallest categories stay hoverable. An always-visible table next to it SHALL list every category with a color swatch, its name, its code, its count and its share of assessed species (one decimal, `< 0.1%` below 0.1, never `0%` for a non-zero count). The chart SHALL set its own `aria.label.description`. The option builder SHALL be pure and name no color.

#### Scenario: Eight slices in order

- **GIVEN** the fixture payload
- **WHEN** the donut option is built
- **THEN** it has eight data items in the order LC, NT, VU, EN, CR, EW, EX, DD and the values are the counts

#### Scenario: Legend lists every category

- **WHEN** the legend table is rendered
- **THEN** it has eight rows, including EW with `83` and EX with `951`, each with a swatch, name, code, count and share

#### Scenario: Small shares readable

- **GIVEN** a count of 83 of 175,794
- **WHEN** its share is formatted
- **THEN** it reads `< 0.1%`

#### Scenario: Builder names no color

- **WHEN** the option builder source and output are inspected
- **THEN** no color value is present (colors come from the chart theme palette `iucnCategory`)

### Requirement: Taxonomic groups are a sorted bar chart with a measure toggle

The "Species groups" block SHALL draw the eight groups (mammals, birds, amphibians, reptiles, fishes, insects, plants, fungi) as horizontal bars starting at zero, sorted in descending order of the selected measure, with a `MeasureToggle` "% threatened" (the default) and "Extinct species" (the EX count). Fishes, insects, plants and fungi (under 80% of described species assessed) SHALL carry an asterisk in the chart label, the tooltip and the table row header, with a footnote that says so. A note SHALL state the share in words: threatened species divided by assessed species, leaving out those classed as extinct or data deficient, and its assumption about data deficient species. The tooltip SHALL show the assessed species, the threatened species and the share. A hidden live region SHALL announce the toggle. A table of the groups (collapsed under "View data table") SHALL list for every group the assessed, threatened, % threatened, extinct, extinct in the wild and data deficient counts and follow the selected sort. The option builder SHALL be pure.

#### Scenario: Default measure and order

- **GIVEN** the fixture payload
- **WHEN** the block is rendered
- **THEN** the toggle has "% threatened" selected and the bars are ordered by percentage, highest first (plants 42.2%, then amphibians 41.0%, fungi 38.9%)

#### Scenario: Toggle to extinct

- **WHEN** the user selects "Extinct species"
- **THEN** the bars are re-sorted by the EX count (birds 164, then plants 145), the axis shows species, and the live region announces the change

#### Scenario: Asterisks

- **WHEN** the labels and the table are read
- **THEN** exactly fishes, insects, plants and fungi carry an asterisk and the footnote is present

#### Scenario: Fungi have no extinct species

- **GIVEN** fungi with EX 0
- **WHEN** the extinct measure is shown
- **THEN** fungi has a zero-length bar and `0` in the table, not a missing value

#### Scenario: Percentages per group

- **GIVEN** the fixture payload
- **WHEN** the percentages are computed
- **THEN** mammals read `26.5%` (1,372 of 5,185 assessed species after removing extinct and data deficient)

#### Scenario: Table is the text equivalent

- **WHEN** the disclosure is opened by keyboard
- **THEN** it exposes a focusable scroll region with the eight groups and every count

### Requirement: The Living Planet Index chart highlights the World and toggles the regions

The "Living Planet Index" block SHALL draw the index for 1970 to 2022 as a line chart on the categorical palette: the World as the highlighted series (first color, thicker line) with its confidence band built by `buildConfidenceBandSeries` from the upper and lower estimates, and the five regions in the option at all times with a fixed color each (categorical slots 2 to 6 in the payload order), listed in a wrapping legend and **unselected by default** so the legend toggles them without repainting any series. A reference line at 1 SHALL be labelled "1970 level" and the value axis SHALL include zero. A sentence SHALL say what the index is (the average change in the relative abundance of monitored vertebrate populations since 1970, not a count of species or individuals) and SHALL state the World's change since 1970 from the payload with the real minus sign. The block SHALL credit WWF and ZSL with `OriginCredit`, including the trademark disclaimer. A table by year (newest first, collapsed) SHALL list the World's central, lower and upper estimates and the central estimate of each region, with an em dash for `null`. A missing value is a gap, never zero.

#### Scenario: World change

- **GIVEN** the fixture payload with the World's 2022 central estimate 0.268
- **WHEN** the sentence is rendered
- **THEN** it states a decline of about 73% since 1970 with U+2212 where a sign is printed

#### Scenario: Regions off by default

- **WHEN** the chart option is built
- **THEN** the legend selection has the World on and the five regions off, and all six series are present in the option

#### Scenario: Color follows the entity

- **WHEN** a region is toggled on and off
- **THEN** its color and the colors of the other series do not change

#### Scenario: Band

- **WHEN** the chart option is built
- **THEN** it contains the band's two stacked series for the World, excluded from the tooltip

#### Scenario: Reference line

- **WHEN** the chart option is built
- **THEN** a reference line at 1 is labelled "1970 level" and the value axis includes zero

#### Scenario: Trademark disclaimer

- **WHEN** the block is rendered
- **THEN** the credit line names WWF and ZSL and says the use of "Living Planet Index" does not imply endorsement

### Requirement: Threatened species by country is a 2022 choropleth with a measure toggle

The "Threatened species by country" block SHALL draw a choropleth on the `heat` ramp with a `MeasureToggle` of Total (the default), Mammals, Birds, Fish and Plants (with `grid` below `sm`). A visible line above the map SHALL say the data is from 2022, taken from the payload's `year`, and the page SHALL NOT render a `YearSlider`. The **total** SHALL be the sum of the four groups only for countries that have all four values, and `null` (no data) for any other country; a country with a missing group keeps its other measures. Class breaks SHALL be fixed (not quantiles): total < 50 / 50-100 / 100-250 / 250-600 / >= 600; mammals and birds < 5 / 5-10 / 10-20 / 20-50 / >= 50; fish < 10 / 10-25 / 25-60 / 60-150 / >= 150; plants < 5 / 5-25 / 25-100 / 100-400 / >= 400. The HTML legend SHALL name every class and "No data". Notes SHALL say that counts are not rates and depend on a country's size and richness, that mammals exclude whales and porpoises, and that fish come from FishBase. A ranking table of the shown measure (collapsed under "View data table", sortable headers, selection shared with the map, a value column per group and the total) SHALL carry every value as text, with an em dash for `null`. The option builder and the total rule SHALL be pure.

#### Scenario: Total only with four values

- **GIVEN** a country with mammals 10, birds 20, fish 30 and plants `null`
- **WHEN** the total is computed
- **THEN** it is `null`, and the country still has 10 mammals, 20 birds and 30 fish for the other measures

#### Scenario: Total sum

- **GIVEN** Brazil with 97, 155, 360 and 1,346
- **WHEN** the total is computed
- **THEN** it is 1,958

#### Scenario: Class assignment

- **GIVEN** the total measure
- **WHEN** a country with 107 and one with 563 are classified
- **THEN** they fall in the 100-250 and 250-600 classes

#### Scenario: Year notice, no slider

- **WHEN** the block is rendered
- **THEN** the text "2022" is visible above the map and no range input is present

#### Scenario: Toggle follows measure

- **WHEN** the user selects "Birds"
- **THEN** the map, the legend labels and the table sort follow the birds measure and a live region announces it

#### Scenario: Missing countries are inert

- **GIVEN** a region without a value
- **WHEN** it is hovered
- **THEN** it has no tooltip or emphasis

#### Scenario: Table lists every value

- **WHEN** the table is opened
- **THEN** it lists every country with its four group counts and total as text

### Requirement: Every chart has an accessible text equivalent

Every chart SHALL be paired with a table or text equivalent of its data: the donut by its always-visible legend table, the group bars by the group table, the Living Planet Index by the year table and the map by the ranking table. Collapsed tables SHALL use `DataTableDisclosure` with a keyboard-focusable scroll region and an em dash for a missing value. Multi-series charts SHALL show a legend; color SHALL never be the only carrier of identity.

#### Scenario: Four equivalents

- **WHEN** the page is rendered with every section fresh
- **THEN** one always-visible category table and three "View data table" disclosures are present

#### Scenario: Axe

- **WHEN** the axe scan runs on `/endangered-species/` in both themes
- **THEN** it reports no violations

### Requirement: Each block credits its source next to it

Each block SHALL show a "Data:" attribution (`DataAttribution`) built from its payload's `meta.source`, with the upstream origin credit (`OriginCredit`) in the `extra` slot: the GBIF blocks credit "The IUCN Red List of Threatened Species" by IUCN with its dataset citation and DOI, via GBIF, with the license CC BY 4.0 and the disclaimer; the Living Planet Index block credits WWF and ZSL via Our World in Data; the map block credits the World Bank with the IUCN, UNEP-WCMC and FishBase origins and their license. The links SHALL use the shared underlined link style.

#### Scenario: GBIF credit

- **WHEN** a GBIF block is rendered
- **THEN** the "Data:" line names GBIF with its license, the origin credit names IUCN, shows the DOI `10.15468/0qnb58` and the CC BY 4.0 license link

#### Scenario: Map credit

- **WHEN** the map block is rendered
- **THEN** the credit names the World Bank (CC BY 4.0), IUCN and UNEP-WCMC, and FishBase for fish

### Requirement: Page metadata, title, structured data and discoverability

The page title SHALL be "Endangered Species & IUCN Red List Data" (the root template appends ` | eco-metrics earth`) while the `<h1>` SHALL stay "Endangered Species"; the meta description SHALL be the live description of the page-metadata capability; the page SHALL be indexable (no `noindex`), appear in the sitemap with the home card, and have a category `og-image`. The page SHALL render one schema.org `Dataset` JSON-LD built with `buildMultiProviderDatasetJsonLd` from the sections that are shown, listing the provider and the origins of every shown section as `isBasedOn` `CreativeWork` entries and the license of each, and none when no section is shown.

#### Scenario: Title and heading

- **WHEN** `/endangered-species/` is rendered
- **THEN** the title is "Endangered Species & IUCN Red List Data | eco-metrics earth" and the `<h1>` is "Endangered Species"

#### Scenario: Indexable and listed

- **WHEN** the page, the home and the sitemap are rendered
- **THEN** the page has no `noindex`, the home has a card for it and the sitemap lists `/endangered-species/`

#### Scenario: JSON-LD from present sections

- **GIVEN** the World Bank section unavailable
- **WHEN** the JSON-LD is built
- **THEN** it lists GBIF, IUCN, Our World in Data and WWF/ZSL and nothing of the World Bank section
- **AND** its `license` has both CC BY 4.0 and CC BY-SA 4.0

#### Scenario: No JSON-LD without data

- **GIVEN** no section shown
- **WHEN** the page content is built
- **THEN** no `Dataset` JSON-LD is rendered

### Requirement: The skeleton matches the page

`CATEGORY_SKELETONS['endangered-species']` SHALL declare blocks that repeat the real layout (intro, key figures with four cards, donut with its legend, bar chart, line chart, map) with sample copy drawn as bars, using only the skeleton tokens, so nothing above the fold shifts when the page arrives.

#### Scenario: Skeleton is client-safe and complete

- **WHEN** the skeleton test and `category-navigation.spec.ts` run
- **THEN** the entry exists, the drift is within the existing tolerance and the category is live (`isLiveCategory`)

### Requirement: Accessible, mobile-ready presentation using tokens only

The new components SHALL use only design tokens (no Tailwind palette colors or arbitrary color values), keep 44 px touch targets for toggles and disclosure summaries, show no horizontal overflow at 360 px (cards and charts bleed through the page gutter as in the other pages), and remount a chart whose set of series changes with a toggle through `ChartPanel`'s `chartKey`.

#### Scenario: Token guard

- **WHEN** `designTokens.test.ts` runs
- **THEN** it passes with the allowlist unchanged

#### Scenario: Mobile overflow

- **WHEN** the page is opened at 360 px width
- **THEN** the document has no horizontal scroll

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/endangered-species.spec.ts` SHALL run against the fixture server, never a live provider. The fixture server SHALL gain a GBIF route group (selecting the file by the sorted `highertaxonKey` values of the request) and a World Bank route group, `HEAD` answering like `GET`; the Living Planet Index chart and its indicator metadata SHALL be added to the OWID fixtures; the wrapper SHALL start the API with `GBIF_BASE_URL` and `WORLD_BANK_BASE_URL` pointing at it. The shared axe, SEO, sitemap and category-navigation specs SHALL include the category, `LIVE_CATEGORY_SLUGS` SHALL list it in navigation order and no spec SHALL use `/endangered-species/` as a placeholder example.

#### Scenario: Coverage

- **WHEN** `npm run e2e` runs
- **THEN** the spec covers the render of the five blocks with their headings, the key figures, the donut legend, the group toggle and asterisks, the legend toggling of a region, the map toggle and the 2022 notice, the four tables, the attribution links, no stale or unavailable state, no console errors and no overflow on mobile

#### Scenario: Smoke tagging

- **WHEN** the spec is read
- **THEN** only render, overflow and main-control checks are tagged `@smoke`; header, SEO, attribution and provider-state checks are not

#### Scenario: Healthy providers only

- **WHEN** the E2E spec runs
- **THEN** it asserts the healthy state only (no stale notice, no `DataUnavailable`), as `ocean-health` does; per-provider degradation is covered by the API tests (each endpoint answers `502` independently of the others) and the Jest page-state tests, because the API and web caches plus the global-setup pre-render make a run-time provider failure non-deterministic in E2E

#### Scenario: Health probes reach the fixture server

- **WHEN** the API health dependencies endpoint is called in E2E
- **THEN** `gbif` and `world-bank` are `up` through the fixture server

#### Scenario: Placeholder examples moved

- **WHEN** the unit and E2E suites are read
- **THEN** none uses `endangered-species` as a placeholder category example (the page tests use another placeholder)

### Requirement: Web unit tests cover the pure logic and components

Jest tests (`it(...)`) SHALL cover the shape guards, the percentage formula, the key figures, the legend rows, the group sort and asterisk set, the total-sum rule and class breaks, the option builders (including that they name no color), the structured data, and the components for each state (fresh, stale notice, unavailable, failed) with zero warnings or errors. A page-level test SHALL render the content with each provider section unavailable in turn and assert that only that section shows `DataUnavailable` under its heading while the other sections render.

#### Scenario: Suite is clean

- **WHEN** `npx nx test web` runs
- **THEN** the new tests pass with no console errors or warnings and the 80% thresholds hold
