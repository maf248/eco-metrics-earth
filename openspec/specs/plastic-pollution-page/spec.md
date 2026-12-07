# plastic-pollution-page Specification

## Purpose

Render the `/plastic-pollution/` page: key figures, plastics use, waste fates by region, leakage, the by-country map and ranking, and the 2060 outlook scenarios, in five independently degrading sections loaded server-side, with a methodology note, attribution, SEO, accessibility and lazy charts.

## Requirements

### Requirement: The page loads its five sections in parallel, server-side

`/plastic-pollution/` SHALL be registered in `CATEGORY_PAGES` with `defineSectionedProviderCategoryPage` and five sections, each with its own `provider` and `load` (`fetchProviderPayloadFromBff` with a shape guard): `plasticsUse` (OECD), `waste` (OECD), `leakage` (OECD), `countries` (Our World in Data) and `outlook` (OECD). The reads SHALL run concurrently and the content SHALL be server-rendered, in the HTML of a direct visit, with no loading fallback. The page's date for the sitemap SHALL be the latest of the section dates: `meta.source.lastUpdated` of each section.

#### Scenario: Sections resolve independently

- **GIVEN** the `countries` read failing with a provider `502` and no snapshot
- **WHEN** the page renders
- **THEN** the other four sections render normally and the by-country section shows the unavailable state under its heading

#### Scenario: Every read fails

- **GIVEN** all five reads failing for a reason other than a provider outage
- **WHEN** the page loads
- **THEN** the load throws and nothing is cached

#### Scenario: Complete HTML on a direct visit

- **WHEN** `/plastic-pollution/` is requested without executing JavaScript
- **THEN** the `<h1>`, the intro sentence, the key figures, the five section headings, the data tables, the methodology note and the `Dataset` JSON-LD are present outside any hidden element

#### Scenario: Sitemap date comes from the data

- **GIVEN** OECD sections dated `2024-07-26` and a `countries` payload dated `2026-01-14`
- **WHEN** the registry's `lastModified` is evaluated
- **THEN** it is `2026-01-14`

### Requirement: The intro sentence is derived from the waste payload

The page SHALL open with one two-sentence paragraph built from the `waste` payload, never hard-coded: "Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or ends up in nature, and some of it ends up in the ocean." The recycled share SHALL be the world recycled waste of the last year divided by the world total of the four fates; below 10% the first clause reads "less than 1 tonne in 10 is recycled", otherwise "{N}% is recycled" with the whole percent. With no shown `waste` payload no intro SHALL be rendered.

#### Scenario: Under a tenth

- **GIVEN** the real `waste` payload (recycled 32.8 of 353.3 Mt in 2019)
- **WHEN** the intro is built
- **THEN** it reads "Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or ends up in nature, and some of it ends up in the ocean."

#### Scenario: A tenth or more

- **GIVEN** a payload whose last year recycles 12.4%
- **WHEN** the intro is built
- **THEN** its first clause reads "Of the plastic we throw away, 12% is recycled."

#### Scenario: No waste payload

- **GIVEN** no shown `waste` payload
- **WHEN** the page renders
- **THEN** no intro paragraph is rendered

### Requirement: Key figures state three numbers, each from its own section

A key figures panel SHALL follow the intro with three figures in this order, each derived from its own section's shown payload, each with a label, a value, its year, one or two secondary lines, a one-line method and its source, with no analogy:

1. Plastic waste that gets recycled, 2019 (OECD, `waste`; the label carries the last year of the payload): the world recycled share of the last year as a whole percent ("9%"), with "32.8 Mt of 353 Mt of plastic waste in 2019" and the share of the first year ("4% in 2000"); the method line SHALL say it is the OECD's estimate and that the share is what is recycled, not what is collected.
2. Plastic leaked to nature each year, 2019 (OECD, `leakage`): the 2019 world `macro + micro` in whole millions of tonnes ("22 Mt"), with "19.4 Mt larger pieces and 2.7 Mt microplastics" and "6.1 Mt of it reaches rivers, lakes and the ocean"; the method line SHALL say it is modelled, covers mismanaged and littered waste and microplastic sources, and does not count plastic burned in the open.
3. Plastic already in the ocean (OECD, `leakage`): the last year's world `oceanStock` in whole millions of tonnes ("30 Mt"), with the stock in rivers and lakes ("109 Mt more in rivers and lakes") and the flow of the year ("1.7 Mt more reached the ocean in 2019"); the method line SHALL say it is the stock the OECD model has accumulated by 2019 and that other estimates differ.

The panel SHALL render only the figures whose section has a shown payload and SHALL NOT render when none has. A section's stale notice or unavailable state SHALL stay in that section's slot, never on the panel. Every number SHALL come from a pure function over the payload and every figure SHALL name its year from the payload.

#### Scenario: Recycled figure

- **GIVEN** the real `waste` payload
- **WHEN** the figure is built
- **THEN** the value is "9%", the secondary line has "32.8 Mt", "353 Mt" and "2019", and it names "4%" and "2000"

#### Scenario: Leakage figure

- **GIVEN** the real `leakage` payload
- **WHEN** the figure is built
- **THEN** the value is "22 Mt" and the lines have "19.4 Mt", "2.7 Mt" and "6.1 Mt"

#### Scenario: Ocean stock figure

- **GIVEN** the real `leakage` payload
- **WHEN** the figure is built
- **THEN** the value is "30 Mt" and the lines have "109 Mt" and "1.7 Mt"

#### Scenario: A section without a payload leaves out its figures

- **GIVEN** no shown `leakage` payload
- **WHEN** the panel is built
- **THEN** only the recycled figure is rendered, and with no payload at all no panel is rendered

### Requirement: Plastics use shows world use and the applications

The plastics use section SHALL be a card titled "Plastics use" with a line chart of the world `use` from `startYear` to `endYear` (value axis from zero) and a horizontal bar chart of the applications for the last year, largest first, with the share of each in the text of the chart's data table. It SHALL state the primary and the secondary (recycled) plastic of the last year and the secondary share, from the payload ("29 Mt of the 460 Mt was made from recycled plastic, 6%"), as a takeaway sentence below the line chart and its data table, so the skeleton, which has no slot for it, matches the page. The applications SHALL be labelled as world values (the OECD publishes no regional breakdown) and the section SHALL NOT offer a region selector. A `YearDataTable` SHALL list year, world use, primary and secondary, and a `DataTableDisclosure` table SHALL list the applications.

#### Scenario: Line and bars

- **GIVEN** the real `plastics-use` payload
- **WHEN** the section renders
- **THEN** the line has 30 points ending at 459.7 and the bars list the applications with packaging first (142.6)

#### Scenario: Secondary share sentence

- **GIVEN** the real payload
- **WHEN** the sentence is built
- **THEN** it names 29 Mt, 460 Mt and 6%, computed from the payload

#### Scenario: Data tables

- **WHEN** the section renders
- **THEN** both charts have a data table in a collapsed disclosure and an `aria` description of their own

### Requirement: Waste fates are 100% stacked bars with a region selector

The waste section SHALL be a card, introduced by a sentence that names the four fates ("... or mismanaged or littered (dumped, burned in the open or dropped as litter)"), titled "What happens to plastic waste" with a 100% stacked bar chart, one bar per year from 2000 to 2019, stacked bottom to top as recycled, incinerated, landfilled and "mismanaged or littered", for the selected region. A labelled native `<select>` with the visible label "Region" (and screen reader only words "for plastic waste", so it differs in name from the select of the leakage card) SHALL list World (default) and the 15 OECD regions by their readable English names, be operable by keyboard and announce the selected region in a polite live region. The chart and the table SHALL follow the selection. Every series SHALL have a text legend and the last bar SHALL carry a value label (whole percent) beside each of its segments, so nothing relies on color alone. The tooltip SHALL print the year, each fate in Mt and in percent. A `YearDataTable` SHALL list year, the four fates, the total and the recycled share. A note SHALL say that the mismanaged series includes littered plastic.

#### Scenario: World by default

- **WHEN** the section renders
- **THEN** the selector shows World, the chart has 20 bars and the last bar's labels read 9%, 19%, 49% and 22% (recycled, incinerated, landfilled, mismanaged or littered)

#### Scenario: Region change

- **WHEN** the user selects "China"
- **THEN** the chart, the table and the live region follow, and nothing is fetched

#### Scenario: Keyboard and labels

- **WHEN** the selector is focused and an option is chosen with the keyboard
- **THEN** the selection changes and is announced
- **AND** the selector has a visible label and a 44 px target

#### Scenario: Fates add up

- **WHEN** the percent labels of the last world bar are summed
- **THEN** they add up to 100 within rounding

### Requirement: Leakage is a funnel of one year, a stock chart and a garbage patch card

The leakage section SHALL be a card titled "Plastic leakage into nature and the ocean" with, for a region selected in its own labelled `<select>` (World by default, same options and behavior as the waste selector, its own state; visible label "Region" with the screen reader only words "for plastic leakage"):

1. a funnel strip of five steps for 2019, read as an ordered list with connecting arrows: plastic waste (the four fates of the waste payload added), mismanaged or littered, larger pieces leaked to nature (`macro`), reached rivers, lakes and the ocean (`toWater`) and reached the ocean that year (`toOcean`), each with its value in Mt (whole from 10 Mt, one decimal from 1 to 10 Mt, two significant figures under 1 Mt), and, beside the third step and outside the chain, a side note ("Not part of these steps: ...") with the microplastics (`micro`) and the total (`macro + micro`) that says the microplastics do not come from waste, and an explainer that not all mismanaged or littered waste is leaked to nature, left out when the waste steps are missing; every step SHALL be part of the step before it;
2. an area chart of the accumulated stock in rivers and lakes and in the ocean from 2000 to 2019 (value axis from zero) with a text legend, and a `YearDataTable` of year, to water, to the ocean and both stocks;
3. a Great Pacific Garbage Patch card with "about 79,000 tonnes of plastic float in the patch, a lower bound (range 45,000 to 129,000)", "over 1.6 million km2", "at least 46% of the mass is fishing nets" and "microplastics are 94% of the pieces but 8% of the mass", each from the payload, with the Lebreton et al. credit; the card SHALL NOT depend on the region selector.

The funnel and the stock chart SHALL use the `leakage` payload, and the first two funnel steps SHALL use the 2019 total and mismanaged values per region of the `waste` payload (the card receives those values, not the whole payload); when `waste` has no shown payload the funnel SHALL omit its first two steps and say so.

#### Scenario: World funnel

- **GIVEN** the real payloads
- **WHEN** the section renders for World
- **THEN** the steps read 353, 79, 19, 6.1 and 1.7 Mt in that order and the side note reads 2.7 Mt of microplastics and 22 Mt in all

#### Scenario: A region

- **WHEN** the user selects "India"
- **THEN** the funnel, the chart and the table show India's values and the garbage patch card is unchanged

#### Scenario: Waste missing

- **GIVEN** no shown `waste` payload
- **WHEN** the section renders
- **THEN** the funnel starts at "larger pieces leaked to nature" and a note says the waste steps are unavailable

#### Scenario: Garbage patch card

- **WHEN** the card renders
- **THEN** its numbers come from the payload and the Lebreton et al. citation is shown with it

#### Scenario: Stock chart and table

- **WHEN** the chart renders for World
- **THEN** it has two series ending at 109.4 and 30.4 and a data table

### Requirement: By country shows the map, a measure toggle and a ranking

The countries section SHALL be a card titled "Plastic pollution by country" with a `ChoroplethMap` of Cottom et al.'s 2020 estimate on the sequential ramp in five fixed classes plus "No data", a text legend (`MapLegend`) and a `MeasureToggle` "Total / Per person" (per person by default). The classes SHALL be, per person: below 1 kg, 1 to 5, 5 to 10, 10 to 15 and 15 kg or more; and, total: below 10 kt, 10 to 100 kt, 100 to 500 kt, 0.5 to 1 Mt and 1 Mt or more, as named constants. A sortable ranking table (`SortHeader`, `aria-sort`, rank) SHALL list country, total, per person and plastic waste per person, sorted by the selected measure by default, with ranks following the sort; a country with no value SHALL show an em dash and sort last. No country SHALL be highlighted or selected. A note SHALL say the estimate counts more than the OECD's leakage figure, because it includes plastic burned in the open, and SHALL state the World total in whole millions of tonnes and the open burning share from the payload ("about 52 Mt in 2020, of which about 57% was burned in the open"). The Cottom et al. credit (`OriginCredit` through the `extra` slot of `DataAttribution`) SHALL be shown.

#### Scenario: Default view

- **WHEN** the section renders
- **THEN** the toggle shows "Per person", the table is sorted by per person descending and no country is selected

#### Scenario: Total view

- **WHEN** the user selects "Total"
- **THEN** the map legend and classes switch to the total classes and the table sorts by total, with India first (9.28 Mt)

#### Scenario: Sorting

- **WHEN** the user activates the "Country" header
- **THEN** the table sorts by name, `aria-sort` follows and the rank column renumbers

#### Scenario: Missing values

- **GIVEN** a country whose per person value is `null`
- **WHEN** the table renders
- **THEN** its cell is an em dash, it sorts after every value and the map paints it with the no-data fill

#### Scenario: Note derived from the payload

- **GIVEN** the real payload
- **WHEN** the note renders
- **THEN** it names "52 Mt", "2020" and "57%"

#### Scenario: Text legend

- **WHEN** the map renders
- **THEN** a text legend lists the five classes in the measure's unit and "No data", and the map has an `aria` description

### Requirement: The outlook compares three scenarios to 2060

The outlook section SHALL be a card titled "Plastic pollution outlook to 2060" with a line chart of the three scenarios (Baseline, Regional Action, Global Ambition) from 2019 to 2060 for the selected metric, a `MeasureToggle` "Waste / Leaked to nature / In the ocean" on one row with 44 px targets at 360 px (leaked to nature by default; the chart title and the table keep the full metric name), value axis from zero, a text legend and an end-of-line label per scenario. The section SHALL be world only and say so; the region selectors of the other sections SHALL NOT affect it. A `YearDataTable` SHALL list 2019 and every fifth year to 2060 for the three scenarios of the selected metric. A sentence derived from the payload SHALL state the 2060 value of each scenario for the selected metric and the growth of plastics use in the Baseline ("from 460 Mt in 2019 to 1,231 Mt in 2060, 2.7 times"). A note SHALL say these are scenarios, not forecasts, and that both policy scenarios start from 22.08 Mt (read from the payload), which differs from the Baseline's 22.06 Mt by under 0.1%. In user-visible text a non-breaking space SHALL join every number to its Mt unit.

#### Scenario: Default metric

- **WHEN** the section renders
- **THEN** the toggle shows "Leaked to nature" and the sentence reads the 2060 values 44.2, 20.1 and 6.4 Mt

#### Scenario: Metric change

- **WHEN** the user selects "Plastic waste"
- **THEN** the chart, the table and the sentence follow, with 1,014.1, 836.7 and 679.5 Mt in 2060

#### Scenario: Growth sentence

- **GIVEN** the real payload
- **WHEN** the sentence is built
- **THEN** it names 460 Mt, 1,231 Mt and 2.7 times, computed from the Baseline `use`

#### Scenario: World only

- **WHEN** the section renders
- **THEN** it has no region selector and states that the scenarios are published for the world

### Requirement: The methodology note explains the differences between estimates

After the sections the page SHALL render a methodology note, in server-rendered text, that says: the OECD figures are model estimates for 15 regions (not measurements), the latest year is 2019 and the data is not real time; the World value is the sum of the regions; Cottom et al. counts open burning and the OECD does not, so the two are not comparable; and "estimates of plastic in the ocean vary widely: the OECD puts the accumulated stock at about 30 Mt in 2019, while Kaandorp et al. estimate about 3.2 Mt of buoyant plastic in 2020; floating plastic is only part of all plastic in the ocean". The Kaandorp et al. figure SHALL be read from the `leakage` payload and credited with `OriginCredit`, and SHALL appear nowhere else on the page. The note SHALL link to `/data-sources/`.

#### Scenario: Kaandorp only in the note

- **WHEN** the page renders with the real payloads
- **THEN** "3.2 Mt" appears in the methodology note with the Kaandorp et al. citation and nowhere else

#### Scenario: Leakage payload missing

- **GIVEN** no shown `leakage` payload
- **WHEN** the note renders
- **THEN** the ocean estimates sentence is left out and the rest of the note remains

### Requirement: Each section degrades independently

Each section SHALL render through `ProviderBackedContent` under its own `<h2>`: a stale notice under the heading when its payload is old, the unavailable state in place of its body on a provider outage, nothing when its read failed. The four bundled sections SHALL never show a stale or unavailable state.

#### Scenario: Stale countries section

- **GIVEN** a `countries` payload with `meta.stale: true`
- **WHEN** the page renders
- **THEN** a stale notice sits under the by-country heading only

#### Scenario: Failed section renders nothing

- **GIVEN** the `outlook` read failing for a reason other than a provider outage
- **WHEN** the page renders
- **THEN** no outlook card is rendered and the other sections render

### Requirement: Page metadata, one Dataset, attribution, cross-links and accessibility

The page SHALL declare the title override "Plastic Pollution & Ocean Plastic Data" (the `<h1>` and the navigation label stay "Plastic Pollution"), the live description of `page-metadata` and no `noindex`. It SHALL render one `Dataset` JSON-LD built with `buildMultiProviderDatasetJsonLd` from the shown sections only, with `isBasedOn` typed `CreativeWork` for each provider and origin present (OECD, Our World in Data, Cottom et al., Lebreton et al.), each with its license URL, and `license` the summed license (CC BY 4.0). The `variableMeasured` of the countries section SHALL list the total, the per person pollution and the plastic waste generated per person. Every section SHALL show its attribution next to its data (`DataAttribution`, `OriginCredit`). The page SHALL end with links, through `NavigationLink` with trailing-slash hrefs, to `/waste-recycling/` and `/ocean-health/`, and `/waste-recycling/` and `/ocean-health/` SHALL each link to `/plastic-pollution/` in the same way. Every chart SHALL have a data table and an `aria` description, every toggle and selector SHALL be keyboard-operable with a polite live region, nothing SHALL rely on color alone, and both themes and a 360 px viewport SHALL show no horizontal overflow.

#### Scenario: Metadata

- **WHEN** `/plastic-pollution/` is requested
- **THEN** the title is "Plastic Pollution & Ocean Plastic Data | eco-metrics earth", the description is the live one, the canonical URL has a trailing slash and there is no `noindex`

#### Scenario: Dataset from the shown sections

- **GIVEN** the `countries` section unavailable
- **WHEN** the page renders
- **THEN** the `Dataset` has no Cottom et al. or Our World in Data `isBasedOn` and no variable for the countries

#### Scenario: Dataset with all sections

- **WHEN** the page renders with every section
- **THEN** the `Dataset` has the license CC BY 4.0 and `isBasedOn` entries for OECD, Our World in Data, Cottom et al. and Lebreton et al.

#### Scenario: Cross-links both ways

- **WHEN** the plastic pollution, waste and recycling and ocean health pages render
- **THEN** the first links to `/waste-recycling/` and `/ocean-health/` and each of the other two links to `/plastic-pollution/`

#### Scenario: Accessibility

- **WHEN** the axe E2E runs on the page in both themes
- **THEN** it reports no violations

#### Scenario: Mobile

- **WHEN** the page renders at 360 px
- **THEN** the key figures stack, the funnel strip stacks vertically, the selectors keep 44 px targets and nothing overflows horizontally

### Requirement: Charts are lazy and the page is light on mobile

The first chart (plastics use) SHALL NOT be deferred; the other charts and the map SHALL render when they scroll into view (`RenderWhenVisible`, a same-height skeleton in the HTML). Key figures, the funnel strip, the garbage patch card, tables and notes SHALL be server-rendered text. `CATEGORY_SKELETONS['plastic-pollution']` SHALL repeat the layout down to the first chart (intro, three figures, the first card with chart and table), and the registry and skeleton keys SHALL stay equal.

#### Scenario: Only the first chart is eager

- **WHEN** the page loads at the top
- **THEN** only the plastics use chart is initialised until the others scroll into view

#### Scenario: Registry and skeleton in sync

- **WHEN** the keys of `CATEGORY_PAGES` and `CATEGORY_SKELETONS` are compared
- **THEN** they are the same set and include `plastic-pollution`

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/plastic-pollution.spec.ts` SHALL run against the local fixture server (OWID routes for the two Cottom charts and their metadata) and the bundled OECD files, never a live provider, and SHALL cover: the heading and intro; the three key figures; the five section headings; the region selectors; the funnel; the measure toggle and the sort of the ranking table; the metric toggle of the outlook; the page title, description, canonical and absence of `noindex`; the `Dataset` JSON-LD; the cross-links; the sitemap entry of `/plastic-pollution/`; and an axe pass in both themes. Only render, overflow and main-control checks SHALL be tagged `@smoke`. The category navigation, SEO, accessibility and data sources specs SHALL treat the category as live.

#### Scenario: Specs pass

- **WHEN** `npx nx e2e web -- e2e/plastic-pollution.spec.ts --project=chromium-desktop --trace=off --skipNxCache` runs
- **THEN** every test passes against the fixtures

#### Scenario: Navigation to a placeholder

- **WHEN** the navigation spec follows a link to a category
- **THEN** it reaches the destination's heading (no category without data ships today, so the "coming soon" page is covered by unit tests)
