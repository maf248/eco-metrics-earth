## MODIFIED Requirements

### Requirement: Tree cover loss by cause

The cause card SHALL be titled "Tree cover loss by cause" and contain a `CountryExplorer` of its own (World by default; independent of the forest explorer) with a stacked bar chart of tree cover loss per year from the payload's `startYear` (2001) to `endYear`, one series per driver in the payload's order, all seven drivers as published, the semantic `treeCoverLoss` palette (existing tokens only, in that fixed order, no cause green and Wildfire red), a wrapped legend naming every driver, a tooltip that lists the year, each driver with a value and the total, and an axis in million hectares starting at zero. The chart SHALL be below the fold (`RenderWhenVisible`). The subtitle SHALL read "Tree cover loss detected by satellite each year, by dominant cause, in million hectares. It is not the same as deforestation: loss from fires and logging is often followed by regrowth." A note under the chart SHALL say that each cause is the dominant one for a patch of about 1 km, so the split is approximate, and that detection methods improved between 2011 and 2015, which may make recent years look higher than earlier ones. A `YearDataTable` SHALL list the selected entity's years newest first with one column per driver and a "Total" column in thousand hectares. A driver without a value SHALL be `null`: no bar segment, "No value" in the tooltip and an em dash in the table, never 0, and the total SHALL be the sum of the drivers that have a value and be absent only when none has. The table SHALL carry the note "A dash means the source has no value for that cause and year.". The text SHALL never call tree cover loss "deforestation" except to say it is not the same.

#### Scenario: Stacked bars for the default entity

- **WHEN** the card renders with World selected
- **THEN** the chart has seven bar series named as the payload's drivers, all stacked, with the year axis from 2001 to the latest year

#### Scenario: Colour follows the driver

- **WHEN** the user selects a country in which some drivers have no value
- **THEN** every driver keeps its palette slot and the legend still lists all seven

#### Scenario: Null is not zero

- **GIVEN** a country-year with `null` shifting cultivation
- **WHEN** the tooltip and the table are rendered for that year
- **THEN** the tooltip says "No value" for that driver and the table cell is an em dash
- **AND** the total equals the sum of the other drivers

#### Scenario: All drivers null

- **GIVEN** a year in which all seven drivers are `null`
- **WHEN** the table row is rendered
- **THEN** the total cell is an em dash

#### Scenario: Subtitle and note

- **WHEN** the card is rendered
- **THEN** it contains the subtitle and the approximation and detection-change note above, and the word "deforestation" appears only in the sentence "It is not the same as deforestation"

#### Scenario: Selecting a country

- **WHEN** the user selects another country
- **THEN** the chart and table follow it, a live region announces it, no request is made, and the forest area explorer is unchanged

#### Scenario: Chart is deferred

- **WHEN** the page loads
- **THEN** the cause chart's skeleton is served in the HTML at the chart's height and the chart mounts when it scrolls into view
