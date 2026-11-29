## MODIFIED Requirements

### Requirement: Global mean sea level per satellite mission

A section SHALL draw one line per mission, each with its own palette color, a legend and a time axis, with the trend, the rise between the averages of the first and the last complete years and the data end date shown as text. A year SHALL be complete when it has at least one observation of any mission in each of its 12 months, and its average SHALL be the mean of its 12 monthly means.

#### Scenario: One line per mission

- **GIVEN** five missions in the payload
- **WHEN** the option is built
- **THEN** it has five line series with distinct palette positions, and no zero line is drawn

#### Scenario: End date comes from the data

- **GIVEN** `endDate` is `2025-02-15`
- **WHEN** the section renders
- **THEN** the note names February 2025 and says the file is not current
- **AND** a payload ending in another month changes the text accordingly

#### Scenario: Trend is shown

- **WHEN** the section renders
- **THEN** the trend value, its unit and its note are visible as text next to the chart

#### Scenario: Rise over the record

- **GIVEN** 1993 is the first complete year, with an average of −19.26 mm, and 2024 the last one, with 81.89 mm, and the record also covers part of 1992 and of 2025
- **WHEN** the section renders
- **THEN** under the trend it says that from the 1993 average to the 2024 average, the first and last complete years of the record, the global mean sea level rose 101 mm, about 10 cm

#### Scenario: A single odd observation does not set the rise

- **GIVEN** the first or the latest observation of the record is an outlier in an incomplete year
- **WHEN** the rise is derived
- **THEN** it does not change

#### Scenario: Fewer than two complete years

- **GIVEN** the record has no complete year, or only one
- **WHEN** the section renders
- **THEN** no rise sentence is shown and the trend, the chart and the end note are

### Requirement: Key figures show ocean warming, sea level rise and acidity

After the daily SST figure the panel SHALL show, as server-rendered text derived from each section's payload, three headline figures, each naming its period and its source.

#### Scenario: Ocean warming

- **GIVEN** the World anomaly is `+1.10` in 2025, the last year, and the highest World anomaly is `+1.21` in 2024
- **WHEN** the key figures render
- **THEN** the figure shows `+1.10 °C` in 2025 against the 1861–1890 average, and "Warmest year: 2024 (+1.21 °C)"
- **AND** when the last year is itself the highest, the second line says it is the warmest year since the first year of the series

#### Scenario: Sea level rise

- **GIVEN** 1993 is the first complete year, with an average of −19.26 mm, and 2024 the last one, with 81.89 mm
- **WHEN** the key figures render
- **THEN** the figure shows `+10 cm` (the change rounded to whole centimetres), the 1993 average to the 2024 average, and the published trend
- **AND** with fewer than two complete years the sea level figure is left out

#### Scenario: Ocean acidity

- **GIVEN** the first yearly pH average is 8.109 (1989) and the latest is 8.042 (2024)
- **WHEN** the key figures render
- **THEN** the figure shows `+17%` (the change in hydrogen ion concentration, `10^(first − latest) − 1`, rounded to a whole percent), pH 8.11 to 8.04, 1989–2024, at Hawaii
- **AND** a pH that rose shows a negative percentage and says "less acidic"

#### Scenario: Each figure names its source

- **WHEN** the key figures render
- **THEN** each figure ends with its source: Copernicus Climate Pulse, the Met Office Hadley Centre via Our World in Data, the NOAA Laboratory for Satellite Altimetry, and the Hawaii Ocean Time-series via Our World in Data
