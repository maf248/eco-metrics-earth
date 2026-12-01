# water-footprint-table Specification

## Purpose

Defines the `WaterFootprintTable` client component that renders the water-footprint product dataset: local filter and sort state (no refetching, no URL state), native-control accessibility (radio-group filter, sort buttons with `aria-sort`, live-region announcements), responsive layouts (semantic table on desktop, card list on mobile), deterministic contextual equivalents (shower/bathtub references), the per-product measurement scope and its comparability note, readable sub-litre formatting, per-product source attribution, and correct null/empty renderings.

## Requirements

### Requirement: WaterFootprintTable client component with local filter and sort state

A `'use client'` component `WaterFootprintTable` in `apps/web/src/components/water-footprint/WaterFootprintTable.tsx` SHALL receive the full `products: WaterFootprintProduct[]` array as a prop and own all interactive state locally: the active category filter (`'all' | WaterFootprintCategory`, default `'all'`) and the sort (`{ key: 'name' | 'footprint'; direction: 'asc' | 'desc' }`, default `{ key: 'footprint', direction: 'desc' }`). Visible rows SHALL be derived purely as filter → sort on every render. No context, no effects, no URL state, no refetching.

#### Scenario: Initial render

- **GIVEN** the 60-product dataset as props
- **WHEN** the component renders
- **THEN** all 60 products are visible, sorted by water footprint descending
- **THEN** products with `waterFootprintLiters === null` are placed last regardless of direction

#### Scenario: Filter and sort compose

- **GIVEN** the Textiles filter is active
- **WHEN** the user sorts by product name ascending
- **THEN** only Textiles products are visible, ordered alphabetically

### Requirement: Category filter via native radio group

The filter SHALL be a `<fieldset>` with `<legend>` "Filter by category" containing eight native `<input type="radio">` options: "All" (default checked), "Food & Beverages", "Textiles", "Technology", "Manufactured", "Digital & Computing", "Vehicles", "Energy & Extractives" — derived from `waterFootprintCategorySlugMap`. Radios SHALL be keyboard-navigable (native arrow-key behavior). No custom ARIA widget roles. Each radio+label pair SHALL be isolated in its own wrapper element (a `<div>`) so the Tailwind `peer` sibling relationship is scoped to exactly one input+label pair — `peer-checked:` compiles to `.peer:checked ~ label` (general sibling combinator), which without per-pair isolation reaches every following label in the shared flex container and paints them all as active. Exactly one label SHALL visually indicate the checked state at any time (Tailwind `peer`/`peer-checked` styling scoped per pair).

#### Scenario: Filter by Textiles

- **GIVEN** the page shows all 60 products
- **WHEN** the user activates the "Textiles" radio
- **THEN** only the 5 Textiles products remain visible

#### Scenario: Filter by Digital & Computing

- **GIVEN** the page shows all 60 products
- **WHEN** the user activates the "Digital & Computing" radio
- **THEN** only the 5 Digital & Computing products remain visible

#### Scenario: Filter by Vehicles

- **GIVEN** the page shows all 60 products
- **WHEN** the user activates the "Vehicles" radio
- **THEN** only the 3 Vehicles products remain visible

#### Scenario: Return to All

- **GIVEN** the Textiles filter is active
- **WHEN** the user activates the "All" radio
- **THEN** all 60 products are visible again

#### Scenario: Keyboard operation

- **WHEN** a keyboard user tabs into the radio group and uses arrow keys
- **THEN** they can move between filter options and activate them with native radio behavior

#### Scenario: Initial render marks exactly one label as active

- **GIVEN** the page renders with the default "All" filter ("All" is first in DOM order)
- **WHEN** the filter group paints
- **THEN** exactly the "All" label carries the checked (active) styling
- **AND** the other seven labels carry the inactive styling

#### Scenario: Activating a category marks only that label as active

- **GIVEN** the page shows all 60 products with "All" checked
- **WHEN** the user activates the "Food & Beverages" radio
- **THEN** only the "Food & Beverages" label carries the checked (active) styling
- **AND** every other label — including "All", which precedes it in DOM order — carries the inactive styling

### Requirement: Sorting by product name and water footprint

The "Product" and "Water footprint" columns SHALL each render a `<button type="button">` inside their `<th scope="col">`; the button's accessible name SHALL be the column label. Activating an inactive column SHALL sort it ascending; activating the active column SHALL flip its direction. The `<th>` of the active sort column SHALL carry `aria-sort="ascending"` or `aria-sort="descending"`; other `<th>` elements SHALL NOT carry `aria-sort`. The "Category", "Contextual equivalent", and "Source" columns are not sortable.

#### Scenario: Default state

- **WHEN** the table renders with no user interaction
- **THEN** rows are sorted by water footprint descending and the "Water footprint" `<th>` has `aria-sort="descending"`

#### Scenario: Flip the active sort

- **GIVEN** the default state (water footprint, descending)
- **WHEN** the user activates the "Water footprint" sort button
- **THEN** rows are sorted by water footprint ascending (nulls still last) and `aria-sort` becomes `"ascending"`

#### Scenario: Activate the inactive column

- **GIVEN** the default state
- **WHEN** the user activates the "Product" sort button
- **THEN** rows are sorted by product name ascending and the "Product" `<th>` has `aria-sort="ascending"`

### Requirement: Screen-reader announcements for filter and sort changes

A live region with `role="status"` and `aria-live="polite"` SHALL sit above the layouts and SHALL announce the result of every filter or sort change in human-readable form, e.g. "Showing 5 of 60 products — Textiles, sorted by water footprint (high to low)".

#### Scenario: Filter change announced

- **GIVEN** all 60 products are shown
- **WHEN** the user activates the "Textiles" radio
- **THEN** the live region text changes to reflect 5 of 60 products in Textiles with the current sort

#### Scenario: Sort change announced

- **WHEN** the user flips the water-footprint sort to ascending
- **THEN** the live region text reflects the new direction

### Requirement: Keyboard accessibility and focus preservation

Every interactive control (filter radios, sort buttons, source links, methodology disclosures) SHALL be a natively focusable element reachable via Tab. Focus SHALL NOT be lost, reset, or trapped when the table re-renders after a filter or sort change. Because the filter radios are visually hidden (`sr-only`), each filter label SHALL present a visible focus indicator when its radio receives keyboard focus — Tailwind `peer-focus-visible:` styling scoped per pair (the same wrapper isolation as the checked-state styling) — so keyboard users can always see which filter option has focus (WCAG 2.4.7 Focus Visible). The indicator SHALL appear on the focused option's label only.

#### Scenario: Focus survives re-render

- **GIVEN** focus is on the "Textiles" radio
- **WHEN** the user activates it and the table re-renders
- **THEN** focus remains on the "Textiles" radio

#### Scenario: Visible focus indicator on the filter labels

- **GIVEN** the page is open and the filter group is not focused
- **WHEN** a keyboard user tabs into the radio group, then arrows between options
- **THEN** the focused option's label displays a visible focus indicator (focus ring)
- **AND** no other filter label displays a focus indicator

### Requirement: Table semantics on desktop

The desktop layout (≥ `lg`) SHALL render a semantic `<table>` with an `<caption>` ("Water footprint by product", visually hidden), `<thead>` headers with `scope="col"`, and product names as row headers with `scope="row"`. Columns: Product · Category · Water footprint (formatted liters + "L" + functional unit) · Water type · Contextual equivalent · Source.

#### Scenario: Table structure

- **WHEN** the table renders
- **THEN** it exposes the `table` role with a caption, `columnheader` cells with `scope="col"`, and `rowheader` cells with `scope="row"`

### Requirement: Card list on mobile

The mobile layout (< `lg`) SHALL render a `<ul>` card list — one `<li>` per product showing the product name (emphasized text, no headings), category, formatted footprint + functional unit, water type, contextual equivalent, and source attribution. Both structures SHALL render in the DOM with CSS controlling visibility (`hidden lg:block` on the table wrapper, `lg:hidden` on the card list) so each breakpoint gets correct semantics without JavaScript media queries.

#### Scenario: Desktop viewport

- **GIVEN** a viewport ≥ 1024 px wide
- **WHEN** the page renders
- **THEN** the data table is visible and the card list is not

#### Scenario: Mobile viewport

- **GIVEN** a viewport < 1024 px wide
- **WHEN** the page renders
- **THEN** the card list is visible and the data table is not

### Requirement: Contextual equivalents

Each product SHALL display a contextual equivalent computed from constants in `apps/web/src/lib/waterFootprintEquivalents.ts`: `SHOWER_LITERS = 65` (typical 8-minute shower) and `BATHTUB_LITERS = 150` (standard full bathtub). `formatWaterFootprintEquivalents(liters: number | null): string` SHALL follow these deterministic rules:

- `null` → `"—"`
- `liters < 65` → `"under 1 shower"`
- `65 ≤ liters < 150` → `"≈ {n} shower(s)"` with `n = liters / 65`
- `liters ≥ 150` → `"≈ {n} showers · ≈ {m} bathtubs"` with `n = liters / 65`, `m = liters / 150`
- Quotients ≥ 100 round to integers; quotients < 100 keep one decimal; exactly 1 uses the singular noun.

A visible footnote SHALL state the reference values and label them as illustrative references that are not part of the cited dataset. The footnote SHALL carry bottom spacing (a bottom margin, e.g. Tailwind `mb-8`) so it never sits flush against the viewport bottom on desktop nor against the fixed mobile bottom navigation — the app layout's content padding (`pb-20 lg:pb-0`) exactly offsets the fixed bottom nav (`h-20`) on mobile and is zero on desktop, so without its own bottom margin the page's last content element has no breathing room below it.

#### Scenario: Reference values

- **WHEN** `formatWaterFootprintEquivalents` is called with 65, 150, 12760, and 400000
- **THEN** it returns "≈ 1 shower", "≈ 2.3 showers · ≈ 1 bathtub", "≈ 196 showers · ≈ 85.1 bathtubs", and "≈ 6,154 showers · ≈ 2,667 bathtubs" respectively

#### Scenario: No data

- **WHEN** a product has `waterFootprintLiters: null`
- **THEN** its equivalent cell shows "—"

#### Scenario: Footnote disclaimer

- **WHEN** the data renders successfully
- **THEN** a footnote visible on all breakpoints states the shower/bathtub reference values and that they are illustrative, not part of the cited dataset

#### Scenario: Footnote bottom spacing

- **GIVEN** the "All" filter is active and the page is scrolled to the bottom
- **WHEN** the footnote is visible
- **THEN** clear whitespace separates the footnote text from the bottom edge of the viewport on desktop
- **AND** clear whitespace separates it from the top edge of the fixed bottom navigation on mobile

### Requirement: Per-product source attribution

Every product row/card SHALL surface the dataset's attribution fields: the `source` citation rendered as an external link to `sourceUrl` (`target="_blank"` + `rel="noopener noreferrer"`), and the `methodology` text inside a native `<details>` disclosure with a "Methodology" `<summary>` — visible and keyboard-accessible in both the table and card layouts. When the product has a `publisher`, the row/card SHALL also show "via" followed by the shared `SourceAttribution` (publisher name as an external link to the publisher's `sourceUrl`, then `(<license>)`) next to the citation; products without a `publisher` render exactly as before.

#### Scenario: Attribution visible per product

- **WHEN** the table renders
- **THEN** each row shows its source citation as a link to the product's `sourceUrl`

#### Scenario: Methodology disclosure

- **WHEN** a user activates a row's "Methodology" disclosure
- **THEN** the product's `methodology` text becomes visible

#### Scenario: Publisher shown when present

- **GIVEN** a product with `publisher` `{ provider: 'Our World in Data', license: 'CC BY 4.0', sourceUrl: 'https://ourworldindata.org' }`
- **WHEN** the table and the card list render
- **THEN** the row and the card each show "via" followed by a link named `Our World in Data` to `https://ourworldindata.org` and the text `CC BY 4.0`, in addition to the citation link

#### Scenario: No publisher, no change

- **GIVEN** a product without `publisher`
- **WHEN** it renders
- **THEN** no "via" text is shown and the citation and methodology render as before

### Requirement: Null and empty renderings

Products with `waterFootprintLiters === null` SHALL render "No data" in the footprint cell (instead of a number), sort last, and show "—" as their equivalent. When the active filter matches zero products, the component SHALL render the message "No products match the selected filter." in place of both layouts.

The null-handling behavior SHALL be defensive: the `WaterFootprintProduct` contract continues to allow `waterFootprintLiters: null`, and the component SHALL keep rendering it correctly, but the dataset itself SHALL NOT be required to contain a null-footprint entry — the behavior is verified through test fixtures rather than a live dataset row.

#### Scenario: Null footprint product

- **GIVEN** a fixture product with `waterFootprintLiters: null` (no dataset entry is required to carry a null value)
- **WHEN** products are listed
- **THEN** that product shows "No data" for the footprint, "—" for the equivalent, and is ordered last

#### Scenario: Empty filter result

- **GIVEN** a fixture where the active category filter matches no products
- **WHEN** the filter is active
- **THEN** the "No products match the selected filter." message renders and neither the table nor the card list is shown

### Requirement: Water type surfaced per product

Every product row and card SHALL display its measurement scope, rendered from `waterFootprintWaterTypeLabels[product.waterType]` (`'Blue water'`, `'Green + blue'`, `'Green + blue + grey'`, `'Life cycle (on-site)'`, `'Life cycle (total)'`). On desktop this is a "Water type" column; on mobile it is its own line in the card. The column SHALL NOT be sortable — name and water footprint remain the only sort keys.

#### Scenario: Water type on desktop

- **WHEN** the table renders
- **THEN** a "Water type" `columnheader` is present and every row shows its label

#### Scenario: Water type on mobile

- **WHEN** the card list renders
- **THEN** every card shows its water-type label

#### Scenario: Water type is not a sort key

- **WHEN** the user inspects the column headers
- **THEN** only "Product" and "Water footprint" expose sort buttons

### Requirement: Cross-methodology comparability note

A persistent note SHALL be visible on all breakpoints stating that entries are measured on different bases and that values with different water types are not directly comparable, under the heading "How to compare these values". It SHALL be styled and positioned consistently with the existing contextual-equivalents footnote.

This exists because the default sort is water footprint descending across the whole dataset, which places blue-water-only values (Poore & Nemecek) alongside green + blue + grey totals (Mekonnen & Hoekstra) and on-site alongside total life-cycle figures. The ordering is arithmetically correct and semantically misleading without the disclosure.

#### Scenario: Note is visible

- **WHEN** the data renders successfully
- **THEN** the comparability note is present on both the desktop and mobile layouts

### Requirement: Sub-litre water footprint formatting

`formatLiters(liters: number): string` in `apps/web/src/lib/waterFootprintEquivalents.ts` SHALL render values below 1 L with enough significant digits to remain readable, and SHALL leave the rendering of values at or above 1 L byte-identical to its previous output.

The original implementation used `Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })`, which renders `0.00026` as `"0"`. With the `Digital & Computing` entries present that would publish an AI inference footprint of "0 L per prompt".

#### Scenario: Sub-litre value

- **WHEN** `formatLiters(0.00026)` is called
- **THEN** it returns a readable representation of 0.00026, not `"0"`

#### Scenario: Existing renderings unchanged

- **WHEN** `formatLiters` is called with 0.5, 1451.2 and 5400000
- **THEN** it returns `"0.5"`, `"1,451.2"` and `"5,400,000"`

#### Scenario: Sub-litre equivalent reads sensibly

- **WHEN** `formatWaterFootprintEquivalents(0.00026)` is called
- **THEN** it returns `"under 1 shower"`
