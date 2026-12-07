## MODIFIED Requirements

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

### Requirement: Accessibility

Every chart SHALL have a table equivalent and its own `aria.label.description`, every control (including the "Citation and terms" disclosure of the key figures) SHALL be keyboard operable with at least a 44 px target, colors SHALL come only from design-system tokens, and information SHALL NOT depend on color alone.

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
