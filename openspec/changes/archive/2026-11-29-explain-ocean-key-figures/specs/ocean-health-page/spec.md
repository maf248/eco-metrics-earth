## ADDED Requirements

### Requirement: Each key figure states its method

Every figure of the key figures panel SHALL carry a one-line note on how it is calculated, as server-rendered text between its lines and its source.

#### Scenario: One note per figure

- **GIVEN** the four sections have data
- **WHEN** the key figures render
- **THEN** the daily figure says its anomaly compares the day with the average of the same calendar day
- **AND** the warming figure says it is an annual average against the pre-industrial reference period of the dataset
- **AND** the sea level figure says it uses the first and last complete years of satellite data with the annual signal removed
- **AND** the acidity figure says it is the change in hydrogen ion concentration

#### Scenario: Note of the trend comes from the payload

- **GIVEN** `trend.note` is `no glacial isostatic adjustment correction`
- **WHEN** the sea level figure renders
- **THEN** its note contains that text

### Requirement: The panel explains why its two temperature anomalies differ

When the daily and the annual figures are both shown and the daily reference period starts after the annual one ends, one line under the figures SHALL say that the two anomalies are not directly comparable and name the area, the time span and the reference period of each, with the daily area and both periods taken from the payloads.

#### Scenario: Both anomalies are shown

- **GIVEN** a daily baseline of 1991–2020 and an annual baseline of 1861–1890
- **WHEN** the key figures render
- **THEN** the line says the daily anomaly covers one day between 60°S–60°N against 1991–2020, and the annual one a whole year of the world's ocean against 1861–1890

#### Scenario: Only one anomaly is shown

- **GIVEN** the daily or the annual section has no data
- **WHEN** the key figures render
- **THEN** the line is not shown

#### Scenario: Reference periods do not follow each other

- **GIVEN** both sections use the same baseline
- **WHEN** the key figures render
- **THEN** the line is not shown
