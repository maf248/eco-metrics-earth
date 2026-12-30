# wildfires-page Specification

## Purpose

The `/wildfires/` page: a short, plain view of how much land burns, where, how the current year compares, what burns and how much CO2 fires release.

## Requirements

### Requirement: The wildfires page is a live category

`/wildfires/` SHALL be a live, sectioned category page with, in this order: an intro question, the key figures, burned area by country, the year so far, what burns, CO2 from wildfires, a methodology note and related links. Each data section SHALL be a card with its own `<h2>` and a single main idea.

#### Scenario: Page order

- **GIVEN** the four endpoints answer
- **WHEN** `/wildfires/` is requested
- **THEN** the server HTML holds the sections in that order, with one `<h1>`

### Requirement: The page states figures, not conclusions

The page copy SHALL state values with their year and unit and SHALL NOT judge a trend, name a cause for it or predict. Every number, year and place name in a sentence SHALL come from the payload.

#### Scenario: New data changes the text

- **GIVEN** a payload whose last complete year is 2026
- **WHEN** the page is rendered
- **THEN** the key figures name 2026 and 2025 with their values, with no change in the code

#### Scenario: No judgement

- **WHEN** the sentences are built for a payload that rises and for one that falls
- **THEN** both use the same wording and differ only in years and values

### Requirement: Intro and key figures

The page SHALL open with the question "How much land burns each year, where, and what burns?" followed by server-rendered key figures: the area burned worldwide in the last complete year, in the year before, and in the highest year on record, in million hectares.

#### Scenario: Key figures

- **GIVEN** World values of 265,367,600 ha in 2025, 350,691,870 in 2024 and a maximum of 443,511,650 in 2015
- **WHEN** the page is rendered
- **THEN** the text reads "In 2025, 265 million hectares burned worldwide. In 2024, it was 351 million." and "The highest year since 2012 was 2015, with 444 million hectares."

#### Scenario: The last year is the highest

- **GIVEN** the last complete year holds the maximum
- **WHEN** the page is rendered
- **THEN** the second sentence says that it is the highest year since 2012 and does not repeat the value

#### Scenario: Missing World value

- **GIVEN** the previous year has no World value
- **WHEN** the page is rendered
- **THEN** the sentence about that year is left out

### Requirement: Burned area map

The page SHALL show a world map of the last complete year, colored by the share of land burned, with a toggle to hectares and a slider over the complete years. The class limits SHALL be the same in every year, and a place without a value SHALL read "No data".

#### Scenario: Default view

- **WHEN** the page loads
- **THEN** the map shows the share of land burned in the last complete year, with its legend

#### Scenario: Switch to hectares

- **WHEN** the visitor selects hectares
- **THEN** the map, the legend, the ranking and the bars show hectares

#### Scenario: Zero and missing differ

- **GIVEN** a place that reports 0 and one without a value
- **WHEN** the map is drawn
- **THEN** the first is in the lowest class and the second is "No data"

### Requirement: Ranking and bars per year

The section SHALL include a sortable ranking table of places for the selected year and measure, and bars per year for the selected place, World by default. The map, the ranking and the bars SHALL share the selected place.

#### Scenario: Select a country

- **WHEN** the visitor selects Spain on the map or in the ranking
- **THEN** both mark Spain and the bars show its complete years since 2012

#### Scenario: Clear the selection

- **WHEN** the visitor selects the same place again
- **THEN** the bars return to World

#### Scenario: Aggregates are not ranked

- **WHEN** the ranking is shown
- **THEN** World is not one of its rows

### Requirement: The year so far

The page SHALL chart the cumulative area burned by week of the latest year against the previous year and a shaded band with the range of the earlier years, with a country selector, World by default. The section SHALL say up to which week the data goes.

#### Scenario: Current year against earlier years

- **GIVEN** a payload with year 2026 up to week 49
- **WHEN** the section is rendered
- **THEN** 2026 is the highlighted line and stops at week 49, 2025 is a second line and the band covers 2012 to 2025
- **AND** the text says that the 2026 data goes up to week 49

#### Scenario: Tooltip

- **WHEN** a week is pointed at
- **THEN** the tooltip names the week, both years with their values and the range

### Requirement: What burns

The page SHALL show, for the world and the latest year with data, one bar split into the share of savannas, shrublands and grasslands, forests and croplands, each with a visible name and percentage. The section SHALL say that it uses a different measurement from the rest of the page.

#### Scenario: Shares

- **GIVEN** the World values of 2025
- **WHEN** the section is rendered
- **THEN** it shows 43% savannas, 43% shrublands and grasslands, 7% forests and 7% croplands

#### Scenario: Totals are not mixed

- **WHEN** the section and its table are read
- **THEN** no text compares its hectares with those of the burned area section

### Requirement: CO2 from wildfires

The page SHALL chart the CO2 released by wildfires as bars per complete year since 2003, in million tonnes, with a country selector, World by default. It SHALL note that later regrowth can offset part of these emissions.

#### Scenario: Default view

- **WHEN** the section is rendered
- **THEN** it shows World from 2003 to the last complete year with the axis starting at zero

#### Scenario: Select a country

- **WHEN** the visitor selects Canada
- **THEN** the bars and the table show Canada

### Requirement: Methodology note

The page SHALL end with a short static note, in plain words: satellites miss small or hidden fires, planned and farm burning counts when it is large enough to be seen, land that burns twice in a year counts twice, and the current year appears only in its own section because it is incomplete.

#### Scenario: Note is in the server HTML

- **WHEN** the page is requested without JavaScript
- **THEN** the four points are readable

### Requirement: Wildfire sections degrade independently

A section with aged data SHALL show the stale notice, a section without data SHALL show the unavailable state, and a section whose read failed for another reason SHALL be left out. The other sections SHALL be unaffected.

#### Scenario: One section unavailable

- **GIVEN** `year-to-date` answers `502`
- **WHEN** the page is rendered
- **THEN** that section shows the unavailable state and the other sections show their data

#### Scenario: Key figures follow burned area

- **GIVEN** `burned-area` has no payload
- **WHEN** the page is rendered
- **THEN** the key figures are not rendered

### Requirement: Attribution and structured data

Each data section SHALL credit Our World in Data and GWIS (and FAO for the share of land) with their licenses, and SHALL say that the data was adapted. The page SHALL declare one `Dataset` in JSON-LD built from the sections present.

#### Scenario: Credits

- **WHEN** a data section is rendered
- **THEN** the provider, the origin and the CC BY 4.0 license are linked next to its chart

#### Scenario: No section available

- **GIVEN** no section has a payload to show
- **WHEN** the page is rendered
- **THEN** no `Dataset` is declared

### Requirement: The wildfires page is accessible

Every chart SHALL have a text alternative and a data table with the same values, no information SHALL depend on color alone, and the page SHALL pass the axe audit in both themes and not overflow at 360 px.

#### Scenario: Audit

- **WHEN** axe runs on the page in light and dark themes with a country selected
- **THEN** it reports no violations

#### Scenario: Tables

- **WHEN** a "View data table" disclosure is opened
- **THEN** it lists the values of its chart, with a dash where a value is missing

### Requirement: Related pages are linked

The wildfires page SHALL link to `deforestation`, `co2-emissions` and `air-quality`, and the deforestation page SHALL link to `wildfires`.

#### Scenario: Links

- **WHEN** both pages are rendered
- **THEN** each link ends with a trailing slash and describes what the target shows

### Requirement: E2E coverage of the wildfires page

The end-to-end tests SHALL cover the page against committed captures of the real provider responses, without network access to it.

#### Scenario: Fixtures

- **WHEN** the suite runs offline
- **THEN** the page renders its sections from the local fixture server
