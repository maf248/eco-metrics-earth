## ADDED Requirements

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

## MODIFIED Requirements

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
