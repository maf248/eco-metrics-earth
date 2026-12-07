# reforestation-page Specification

## Purpose

The `/reforestation/` page: key figures, planted vs natural forest, forest expansion by country, restoration pledges with the satellite view of tree cover change, and mangroves, in four independently degrading sections, with attribution, SEO, accessibility and structured data.

## Requirements

### Requirement: The reforestation page is a live, sectioned category

`/reforestation/` SHALL be registered with `defineSectionedProviderCategoryPage` with the sections `composition` (FAOSTAT), `expansion` (Our World in Data), `restoration` (bundled) and `mangroves` (bundled), read concurrently, each with its own provider state. The `<h1>` SHALL stay "Reforestation".

#### Scenario: Registry entry

- **WHEN** `CATEGORY_PAGES` is inspected
- **THEN** `reforestation` has the four section keys and a `CATEGORY_SKELETONS` entry and a home card summary

#### Scenario: Every section failing

- **GIVEN** every read failing
- **WHEN** the page loads
- **THEN** the load throws and nothing is cached

### Requirement: Page order

The page SHALL render a static intro, the key figures strip, the cards Planted vs natural, Forest expansion by country, Pledges and potential and Mangroves (each with its own `<h2>`), the closing line and the related links, in that order.

#### Scenario: Order

- **WHEN** the page renders with every section fresh
- **THEN** the headings appear in the stated order

### Requirement: Each section degrades on its own

A live section whose provider is unavailable SHALL replace its body under its heading, a stale one SHALL show the stale notice under its heading, a failed one SHALL render nothing, and the two live sections SHALL use the freshness thresholds `silentDays: 60` and `noticeDays: 400`. The bundled sections (`restoration`, `mangroves`) are always fresh and have no outage state.

#### Scenario: One provider down

- **GIVEN** FAOSTAT unavailable with no snapshot
- **WHEN** the page renders
- **THEN** the Planted vs natural card shows the unavailable state under its heading and the other sections render normally

#### Scenario: Failed section

- **GIVEN** the `expansion` read failing for a reason other than a provider outage
- **WHEN** the page renders
- **THEN** that section and its heading are absent and the rest renders

#### Scenario: Bundled sections have no outage state

- **GIVEN** every provider down
- **WHEN** the page renders
- **THEN** the Pledges and potential and Mangroves cards render their data with no stale notice and no unavailable state

#### Scenario: Stale notice

- **GIVEN** a FAOSTAT snapshot 90 days old
- **WHEN** the page renders
- **THEN** the data is shown under the stale notice naming FAOSTAT

### Requirement: Data dates feed the sitemap

The registry entry SHALL declare the `dataDate` of each section (the bundled sections use their `retrieved` date) and `lastModified` SHALL be the latest of them.

#### Scenario: Latest section date

- **GIVEN** sections dated 2026-10-02, 2026-08-12 and 2025-12-31
- **WHEN** `getCategoryLastModified('reforestation')` runs
- **THEN** it returns 2026-10-02

### Requirement: Key figures strip

The page SHALL show up to four key figures, each with a label, a one-line value, one or two lines, a method line and its source, derived from its own section's payload and omitted when that section has no payload shown; with none left the strip is not rendered. The four are expansion against deforestation (cited FAO FRA 2025), planted forest growth since 1990 (live), restoration documented against pledged (cited), and the forests' net carbon sink (cited).

#### Scenario: Four figures

- **WHEN** every section has data
- **THEN** the strip shows four figures with their sources

#### Scenario: Section without payload

- **GIVEN** the `composition` section unavailable
- **WHEN** the strip renders
- **THEN** the planted figure is absent and the other three remain

#### Scenario: No figures

- **GIVEN** no section with a payload
- **WHEN** the page renders
- **THEN** the strip is not rendered

#### Scenario: Expansion figure text

- **GIVEN** an FRA payload whose latest period is 2015-2025 with expansion 6.78, deforestation 10.9 and net loss 4.12 Mha a year
- **WHEN** the strip renders
- **THEN** the label reads "Forest expansion vs deforestation, 2015-2025" and the value "6.78 vs 10.9 Mha"
- **AND** the first line reads "A year; a net loss of 4.12 Mha a year" and the method line is kept
- **AND** every number comes from the payload

#### Scenario: Expansion without a net loss

- **GIVEN** an FRA period with no net loss value
- **WHEN** the strip renders
- **THEN** the first line reads "A year"

#### Scenario: Restoration figure text

- **GIVEN** pledges with 252 documented of about 1,000 pledged million hectares, a share of 0.252 and 149 countries
- **WHEN** the strip renders
- **THEN** the value reads "25%"
- **AND** the lines read "252 of about 1,000 Mha pledged is documented" and "In 149 countries"
- **AND** every number comes from the payload

#### Scenario: Values on one line

- **WHEN** the strip renders at 360 px and at desktop widths in its two-column layout
- **THEN** every value fits on one line
- **AND** no figure overflows the viewport horizontally

### Requirement: The planted forest figure is derived

The planted forest figure SHALL be the signed whole percent growth of the World `planted` area between the first and the last year with a value, naming both years and areas, and SHALL be omitted when the World has fewer than two such years.

#### Scenario: Growth

- **GIVEN** a World planted area of 191.7 and 314.4 million hectares in 1990 and 2025
- **WHEN** the strip renders
- **THEN** the figure reads `+64%` and names both years

#### Scenario: Too few years

- **GIVEN** a World with one year of planted data
- **WHEN** the strip renders
- **THEN** the figure is absent

### Requirement: The cited figures are numbers with attribution

The cited figures SHALL show the number, its year or period and an `OriginCredit` with the producer, title, DOI or URL, license or publisher terms, and the notice "Figure cited from the source, not modified". The cited FRA figure SHALL keep a visible source line naming the license, linked, and put its full credit in a collapsed "Citation and terms" disclosure right under it. No text, figure or table of a source SHALL be reproduced, and the carbon figure SHALL say the removals are uncertain.

#### Scenario: Credit next to a figure

- **WHEN** the carbon card renders
- **THEN** it shows the citation with the DOI, the notice and a statement that the gross removals are uncertain

#### Scenario: FAO disclaimer

- **WHEN** a figure or section built on FAOSTAT or FAO FRA renders
- **THEN** its credit includes the no-endorsement disclaimer

#### Scenario: Visible source and license

- **WHEN** the expansion figure renders
- **THEN** its source line reads "Source: FAO, Global Forest Resources Assessment 2025 (CC BY 4.0)" on one line, with the license name linked to the license terms

#### Scenario: Credit in a disclosure

- **WHEN** the expansion figure renders
- **THEN** a collapsed native disclosure "Citation and terms" follows its source line, with a 44 px target, operable with the keyboard
- **AND** the full `OriginCredit` (citation, the notice "Figure cited from the source, not modified" and the FAO no-endorsement disclaimer) is in the DOM inside it
- **WHEN** the disclosure is opened
- **THEN** the credit is visible

### Requirement: Planted vs natural chart

The first section SHALL open the page with a stacked area chart from a zero baseline, 1990 to the last year, with the naturally regenerating forest below the planted forest, a text legend and a `YearDataTable` in a `DataTableDisclosure`, and its first chart SHALL NOT be deferred.

#### Scenario: Stack order and baseline

- **WHEN** the chart option is built for World
- **THEN** the first series is the naturally regenerating forest, the second the planted forest, both stacked, and the value axis starts at zero

#### Scenario: Missing years

- **GIVEN** a country with `null` values in some years
- **WHEN** it is selected
- **THEN** the chart draws gaps, the table shows an em dash and the aria description does not print NaN

### Requirement: Planted vs natural controls

The section SHALL have a `MeasureToggle` "Area | % of forest" (percent of the two categories shown, adding to 100%) and its own `CountryCombobox` of the entities of its payload with World selected. An entity under 1 million hectares SHALL be drawn and tabulated in thousand hectares, with the unit named in the chart title, axis, tooltip and table.

#### Scenario: Share view

- **WHEN** the toggle is set to "% of forest"
- **THEN** the axis runs 0 to 100, the two series add to 100 in every year with a value and the table shows percents

#### Scenario: Country selection

- **WHEN** the user picks a country
- **THEN** the chart and the table show that country and no other section changes

#### Scenario: Small country

- **GIVEN** a country whose forest is under 1 million hectares
- **WHEN** it is selected
- **THEN** the axis, tooltip and table use thousand hectares

#### Scenario: Accessible names

- **WHEN** the controls are listed
- **THEN** the toggle and the combobox have their own labels and a polite live region announces a change

#### Scenario: Toggle label matches every entity

- **WHEN** the toggle renders for World and then for a country under 1 million hectares
- **THEN** its options read "Area" and "% of forest" in both cases, and "Million hectares" is not an option name
- **AND** the unit appears in the chart title, axis, tooltip and table

### Requirement: The plantation figure sits with the composition chart

The section SHALL show the cited Lewis et al. 2019 figure (45% of the pledged restoration area is set to become commercial plantations) with its credit when the `restoration` section has data. It SHALL state both carbon quantities with their unit and referent, from the payload.

#### Scenario: Lewis card

- **WHEN** the `restoration` section is fresh
- **THEN** the card and its credit are shown

#### Scenario: Restoration unavailable

- **GIVEN** the `restoration` section failed
- **WHEN** the section renders
- **THEN** the card is absent and the chart is unaffected

#### Scenario: Carbon comparison wording

- **GIVEN** a payload with 42 and 16 gigatonnes of carbon and the year 2100
- **WHEN** the card renders
- **THEN** it reads "Natural forests would store about 42 GtC by 2100, against 16 GtC for the pledged mix with plantations"
- **AND** every number comes from the payload

### Requirement: Forest expansion ranking

The second section SHALL have a labeled period `<select>` (latest first, labels such as `2015-2020`, never a bare year), a stacked horizontal bar chart of the 15 countries with the largest expansion in that period split into afforestation and natural expansion, and a sortable table of every country with a value in the period (`aria-sort`, competition ranks, an em dash for no value), whose caption counts the countries that reported an expansion value.

#### Scenario: Top 15

- **GIVEN** a period with 100 countries with a value
- **WHEN** the ranking chart is built
- **THEN** it has 15 bars in descending order and the table lists all 100

#### Scenario: Period label

- **WHEN** the select renders
- **THEN** its options read `2020-2025`, `2015-2020`, `2010-2015`, `2000-2010` and `1990-2000`

#### Scenario: Unsplit expansion

- **GIVEN** a country with expansion but no afforestation value
- **WHEN** the chart is built
- **THEN** it has one segment named "Expansion (split not reported)"

#### Scenario: Caption counts reported values

- **GIVEN** a period with 100 countries with a value, 3 of them reporting zero
- **WHEN** the table renders
- **THEN** its caption reads "100 countries reported an expansion value"

### Requirement: Expansion values are shown as reported

Natural expansion SHALL be expansion minus afforestation and `null` (an em dash) when negative, never clamped, and a reported zero SHALL be shown as zero.

#### Scenario: Reported zero

- **GIVEN** Brazil reporting expansion 0 in 2010-2015
- **WHEN** the table renders
- **THEN** it shows `0`, not an em dash

#### Scenario: Negative natural expansion

- **GIVEN** a country whose afforestation exceeds its expansion
- **WHEN** it is derived
- **THEN** it is `null` and the table shows an em dash

### Requirement: One country across periods

The expansion section SHALL have its own `CountryCombobox` of the payload's countries, independent of the period select, and for the selected country stacked columns per period of afforestation plus natural expansion, its deforestation as a line on the same axis, and a table with every number.

#### Scenario: Country across periods

- **WHEN** the user picks a country
- **THEN** the columns, the deforestation line and the table show that country for the five periods and the ranking does not change

#### Scenario: Table equivalent

- **WHEN** the section renders
- **THEN** each chart has its table in a `DataTableDisclosure`

### Requirement: Expansion caveats and links

The expansion section SHALL show no world total, SHALL note that only reporting countries are listed, that the set differs by period and that some countries report zero, SHALL explain expansion, afforestation and tree cover gain, and SHALL link to `/deforestation/`.

#### Scenario: No world total

- **WHEN** the section renders
- **THEN** no element shows a sum of countries or a World value

#### Scenario: Cross-link and caveat

- **WHEN** the section renders
- **THEN** it contains the reporting-countries note and a link to `/deforestation/` with a trailing slash

### Requirement: Pledge meter

The third section SHALL show a progress meter of the documented restoration area against the area pledged, with a marker and a text label at the Bonn Challenge target, `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`, the same numbers as visible text, and no animation under `prefers-reduced-motion`. Its percent SHALL be the payload's `documentedShare`.

#### Scenario: Meter semantics

- **WHEN** the meter renders for 252 of 1000 million hectares
- **THEN** it has `role="meter"`, `aria-valuenow` 252, `aria-valuemax` 1000 and an `aria-valuetext` that includes 25%

#### Scenario: Target marker

- **WHEN** the meter renders with a target of 350 million hectares
- **THEN** a marker sits at 35% of the track and the text names the target and its year

#### Scenario: Percent from the payload share

- **GIVEN** pledges of 252 documented of 1000 pledged with a `documentedShare` of 0.25
- **WHEN** the meter and the key figure render
- **THEN** both show 25% from the same field
- **GIVEN** a `documentedShare` of 0.3 with the same areas
- **THEN** the meter shows 30%, not a recomputed value

### Requirement: Pledges sentence and potential cards

Under the meter the section SHALL say that China alone reports 127.4 million hectares, about half of the documented area, and SHALL show cards for the regeneration potential, the forest carbon fluxes and the recovery after 20 years, each with its credit. The country list of the potential card SHALL be a list with "and". It SHALL NOT show regional, marine or freshwater restoration values.

#### Scenario: China sentence

- **WHEN** the section renders
- **THEN** the sentence names China and 127.4 million hectares from the payload

#### Scenario: No regional values

- **WHEN** the section is inspected
- **THEN** it has no regional bar chart and no marine or freshwater figure

#### Scenario: Three cards

- **WHEN** the section renders
- **THEN** the potential, carbon and recovery cards are present with their credits

#### Scenario: Country list

- **GIVEN** a payload listing Brazil, Indonesia, China, Mexico and Colombia
- **WHEN** the potential card renders
- **THEN** the countries read "Brazil, Indonesia, China, Mexico, and Colombia", formatted with `Intl.ListFormat`

### Requirement: Satellite view of tree cover change

The section SHALL show the Potapov net tree cover change 2000 to 2020 as a sortable table of countries with signed values (real minus sign), a `MeasureToggle` "All countries | Net gain only" and a diverging bar chart of the largest gains and losses, each bar labeled with its signed net value. "Net gain only" SHALL use the definition: at least 100,000 ha of tree extent in 2000 and a positive net change.

#### Scenario: Net-gain filter

- **WHEN** the toggle is set to "Net gain only"
- **THEN** the table lists only countries with `extent2000 >= 100000` and a positive net change, and says how many

#### Scenario: Polarity is not color alone

- **WHEN** the chart and the table render
- **THEN** gains carry a plus sign and losses the real minus sign in the bar labels, the tooltip and the table

#### Scenario: Table equivalent

- **WHEN** the diverging chart renders
- **THEN** its table is in a `DataTableDisclosure`

#### Scenario: Bar value labels

- **WHEN** the diverging chart renders at any width from 360 px
- **THEN** every bar shows its net value in million hectares with its sign (for example "+2.14" and "−9.98") at the outer end of the bar, readable without the tooltip and inside the plot area

#### Scenario: One unit in the tooltip

- **WHEN** a bar's tooltip opens
- **THEN** the net, the gain and the loss are all in million hectares, signed

### Requirement: The satellite sentence states the definition

The satellite view SHALL state, from the payload, the global gain and net loss, the number of countries meeting the definition ("43 countries with at least 100,000 ha of tree cover in 2000 gained more than they lost", computed from the dataset), and that tree cover gain includes plantations and regrowth and does not match the FAO forest figures.

#### Scenario: Sentence

- **WHEN** the section renders
- **THEN** it names the baseline, the count from the payload and the dataset credit

### Requirement: Mangrove charts and table

The fourth section SHALL show, for the selected entity (World by default), a line chart of the extent in square kilometres on a data-following axis named in the subtitle, diverging yearly bars of gain (positive) and loss (negative) on one zero axis, and a `YearDataTable` with signed values and the real minus sign. The net change SHALL be derived from the extent differences, and a year with `null` gain and loss SHALL show an em dash for them.

#### Scenario: Diverging bars

- **WHEN** the change chart option is built
- **THEN** gains are positive, losses negative and both share one value axis crossing zero

#### Scenario: Signed table

- **WHEN** the table renders a year with net loss
- **THEN** the net value, the extent difference, is printed with the real minus sign

#### Scenario: Year without a split

- **GIVEN** a year whose `gain` and `loss` are `null`
- **WHEN** the table and chart render
- **THEN** they show an em dash for gain and loss, a gap in the bars, and still the net change from the extent

### Requirement: Mangrove controls and restorable card

The section SHALL have its own `CountryCombobox` of every entity of the payload (World and all countries with data), and a World restorable-area card (hectares, percent, score and year) that stays labeled World whatever the selection and is absent when `restoration` is `null`. It SHALL state that the figures are satellite classifications with their own accuracy.

#### Scenario: Country selection

- **WHEN** the user picks a country
- **THEN** the charts and the table show that country and the card still reads World

#### Scenario: No restoration card

- **GIVEN** `restoration: null`
- **WHEN** the section renders
- **THEN** no card is shown and the charts render

#### Scenario: Distinct names

- **WHEN** the accessible names of the three country comboboxes, the period select and the toggles are listed
- **THEN** all are different

### Requirement: Closing line

Before the related links the page SHALL show the cited Crowther et al. 2015 sentence (about 3.04 trillion trees, 422 per person, about 46% fewer since the start of human civilization) with its credit, only when the `restoration` section has data.

#### Scenario: Closing line

- **WHEN** the `restoration` section is fresh
- **THEN** the sentence and the credit are present

#### Scenario: Section unavailable

- **GIVEN** the `restoration` section failed
- **WHEN** the page renders
- **THEN** the closing line is absent

### Requirement: Structured data

The page SHALL render one schema.org `Dataset` built from the sections with data, with `isBasedOn` typed `CreativeWork`, listing the providers (FAOSTAT, Our World in Data) and the origins with an open license (FAO FRA, Potapov et al., Global Mangrove Watch) and their license URLs, never a cited work whose license is not open, and no `Dataset` when no section has data.

#### Scenario: Open licenses only

- **WHEN** the JSON-LD is built with every section present
- **THEN** every license URL is an open one and no Williams, Harris, Lewis, Poorter, Crowther or UNEP work is listed

#### Scenario: One section missing

- **GIVEN** the `composition` section unavailable
- **WHEN** the JSON-LD is built
- **THEN** it has no FAOSTAT work and no planted forest variable, and still lists Global Mangrove Watch

#### Scenario: No sections

- **GIVEN** no section with data
- **WHEN** the page renders
- **THEN** there is no `Dataset` block

### Requirement: Breadcrumb

The page SHALL render a `BreadcrumbList` with `Home` and `Reforestation`.

#### Scenario: Breadcrumb

- **WHEN** the raw HTML of `/reforestation/` is fetched
- **THEN** it has one `BreadcrumbList` whose second item is `Reforestation`

### Requirement: Metadata

The category SHALL have the title override "Reforestation Data by Country" (49 characters with the site suffix) and the meta description "Reforestation data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves. Data from FAO, Our World in Data and GMW.", and SHALL be indexable.

#### Scenario: Title

- **WHEN** the title of `/reforestation/` is read
- **THEN** it is `Reforestation Data by Country | eco-metrics earth` and the `<h1>` is `Reforestation`

#### Scenario: Description and indexing

- **WHEN** the description and robots tag are read
- **THEN** the description is the text above and the HTML has no `noindex`

### Requirement: Home card

The home page SHALL list reforestation with the summary "How much forest is planted, which countries expand theirs, how far restoration pledges got, and how mangroves fare." (at most 120 characters).

#### Scenario: Summary length

- **WHEN** `LIVE_CATEGORY_SUMMARIES.reforestation` is read
- **THEN** it is at most 120 characters

### Requirement: Cross-links

The page SHALL end with `RelatedCategoryLinks` to `deforestation` and `endangered-species`, rendered whatever the state of the sections.

#### Scenario: Links with every section unavailable

- **GIVEN** every section unavailable
- **WHEN** the page renders
- **THEN** the related links are present with trailing-slash hrefs

### Requirement: Accessibility

Every chart SHALL have a table equivalent and its own `aria.label.description`, every control (including the "Citation and terms" disclosure of the key figures) SHALL be keyboard operable with at least a 44 px target, colors SHALL come only from design-system tokens, information SHALL NOT depend on color alone, and cited card headings SHALL keep a continuous heading order (`<h3>` under a section `<h2>`).

#### Scenario: Keyboard

- **WHEN** a user operates the selectors, toggles and tables with the keyboard
- **THEN** every control is reachable and operable

#### Scenario: Axe

- **WHEN** axe runs on `/reforestation/` in light and dark themes
- **THEN** there are no violations

#### Scenario: Tokens only

- **WHEN** `designTokens.test.ts` runs
- **THEN** the new components use no palette or arbitrary color utilities

#### Scenario: Citation disclosure by keyboard

- **WHEN** a user focuses "Citation and terms" and presses Enter or Space
- **THEN** it opens and shows the credit, and pressing it again closes it

#### Scenario: Cited card heading order

- **WHEN** the headings of the Pledges and potential and Planted vs natural sections are listed
- **THEN** each cited card title is an `<h3>` and no heading level is skipped under the section `<h2>`

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/reforestation.spec.ts` SHALL run against the local fixture server and the bundled files, never a live provider, and SHALL cover the headings, the four key figures and the citation disclosure, the toggles, the selectors, the ranking sort, the meter text, the signed mangrove table, the metadata, the `Dataset`, the cross-links both ways, the sitemap entry and axe in both themes, tagging only render, overflow and main-control checks `@smoke`.

#### Scenario: Specs pass

- **WHEN** `npx nx e2e web -- e2e/reforestation.spec.ts --project=chromium-desktop --trace=off --skipNxCache` runs
- **THEN** every test passes against the fixtures

#### Scenario: Other specs treat the category as live

- **WHEN** the navigation, SEO, accessibility and data sources specs run
- **THEN** they treat `reforestation` as live

#### Scenario: Key figure texts and disclosure

- **WHEN** the key figures test runs
- **THEN** it asserts the new expansion and restoration texts and the license link in the source line
- **AND** it opens "Citation and terms" and finds the FAO no-endorsement disclaimer in it

### Requirement: Small thousand-hectare values keep a decimal

A value shown in thousand hectares SHALL show one decimal when it is above zero and below 10, and whole otherwise; a reported zero SHALL stay "0". The rule applies to the expansion table, the ranking and period tooltips, the composition table, tooltip and axis for small entities, and the tree cover table gain, loss, net and extent.

#### Scenario: Expansion table

- **GIVEN** a country reporting an expansion of 410 ha a year
- **WHEN** the expansion table and the ranking tooltip render
- **THEN** the value reads "0.4" and a reported zero reads "0"

#### Scenario: Composition for a small entity

- **GIVEN** an entity under 1 million hectares whose planted forest is 7,300 ha in a year
- **WHEN** the table renders in thousand hectares
- **THEN** that cell reads "7.3" and a cell of 66,000 ha reads "66"

#### Scenario: Tree cover table

- **GIVEN** a country with a gain of 410 ha and a loss of 410 ha
- **WHEN** the table renders
- **THEN** the gain reads "+0.4" and the loss reads "−0.4" with the real minus sign
- **AND** a country with a net change of exactly 0 reads "0"
