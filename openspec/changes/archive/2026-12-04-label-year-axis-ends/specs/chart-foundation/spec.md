## REMOVED Requirements

### Requirement: Year axes label decades only

**Reason**: Labelling decades only hides the first and last year of a series that starts or ends between decades, so the reader loses where the data stops.

**Migration**: Replaced by "Year axes label both ends and every decade": the same shared helper, which now also labels both ends.

## ADDED Requirements

### Requirement: Year axes label both ends and every decade

Every chart whose category axis is a year range (CO2, per-country temperature, the long-run global series and every other annual chart) SHALL build that axis with one shared helper that keeps every year as a category and labels, and ticks, the first year, the last year and the multiples of a step (10 by default, so decades) that sit far enough from both ends (at least half a step, rounded up, and at least an eighth of the range, so the overlap guard never has to choose between an end and its neighbour at 375 px), with the overlap guard kept and the end labels forced on, so the reader always sees where the series starts and ends and labels stay readable at 375 px. Reference-line labels SHALL be short, placed clear of the data line and never clipped at 375 px.

#### Scenario: Short ranges label only their ends

- **GIVEN** a year axis from 1948 to 1952
- **WHEN** the axis is built
- **THEN** all five years are categories and only 1948 and 1952 are labelled and ticked (1950 is closer than five years to both ends)

#### Scenario: Both ends are labelled

- **GIVEN** a year axis from 1990 to 2019
- **WHEN** the axis is built
- **THEN** 1990, 2000, 2010 and 2019 are labelled and ticked, and no other year is

#### Scenario: A decade next to an end is dropped

- **GIVEN** a year axis from 1950 to 2024
- **WHEN** the axis is built
- **THEN** 1950, 1960, 1970, 1980, 1990, 2000, 2010 and 2024 are labelled, and 2020, four years from the end, is not

#### Scenario: A long range keeps more clearance

- **GIVEN** a year axis from 1850 to 2024
- **WHEN** the axis is built
- **THEN** 1850, every decade from 1880 to 2000, and 2024 are labelled; 1860, 1870, 2010 and 2020, each less than 22 years from an end, are not

#### Scenario: A custom step

- **GIVEN** a year axis from 2000 to 2019 built with a step of 5
- **WHEN** the axis is built
- **THEN** 2000, 2005, 2010, 2015 and 2019 are labelled

#### Scenario: One helper for all year charts

- **WHEN** the CO2, per-country temperature, long-run global and every other annual chart option is built
- **THEN** its x axis comes from the shared helper
