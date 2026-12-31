# ranking-table Specification

## Purpose

The behavior shared by the ranking tables that accompany a map: selection, sorting, scroll, missing values and accessible names.

## Requirements

### Requirement: Map rankings share one table

The ranking tables that accompany the maps of CO2 Emissions, Deforestation, Endangered Species, Air Quality and Wildfires SHALL come from one shared implementation. Each page SHALL supply only its texts, columns, value formats and notes. The table SHALL be collapsed under "View data table", inside a keyboard-focusable scroll region whose header row stays visible.

#### Scenario: Same structure on every page

- **WHEN** a visitor opens the ranking table of any of the five pages
- **THEN** it shows a caption with the measure and the period, a rank column, a column with the flag and name of each place, and the value columns of that page

#### Scenario: Each page keeps its own content

- **WHEN** the tables of two pages are compared
- **THEN** each one keeps its own column headers, units, number formats and notes

### Requirement: Selecting a place in the ranking

Each place name SHALL be a toggle button at least 44 px high that reports its selection to the page, so that the map and the table show the same place. The selected row SHALL be highlighted and exposed to assistive technology.

#### Scenario: Selected row

- **WHEN** a place is selected on the map or in the table
- **THEN** its row is highlighted and has `aria-current="true"`, and its button has `aria-pressed="true"`
- **AND** no other row is marked

#### Scenario: Selection that is not in the table

- **WHEN** nothing is selected, or the selected place has no row (for example World)
- **THEN** no row is marked

### Requirement: The selected row stays in view

The table SHALL bring the selected row into view when the selection, the measure, the period or the order changes, and when the table is opened. It SHALL scroll only its own region, never the page.

#### Scenario: Selection from the map

- **GIVEN** an open ranking table whose selected place is outside the visible part of the region
- **WHEN** the visitor selects that place on the map
- **THEN** the region scrolls until the row is visible below the header, and the page does not move

#### Scenario: Opening the table with a selection

- **GIVEN** a selected place and a closed ranking table
- **WHEN** the visitor opens the table
- **THEN** the row of that place is visible

### Requirement: Sorting the ranking

Each sortable value column SHALL have a sort button in its header, and the active column SHALL expose `aria-sort`. Pressing the active column SHALL reverse the order. Pressing another column SHALL sort by it, highest first unless the page defines the opposite. A column that only informs SHALL have a plain header.

#### Scenario: Reverse the active column

- **WHEN** the visitor presses the header of the active column
- **THEN** the order is reversed and `aria-sort` reflects it

#### Scenario: Sort by another column

- **WHEN** the visitor presses the header of another sortable column
- **THEN** the table is sorted by that column in the first order of that page (largest loss first in Deforestation, highest first in the others)

#### Scenario: Column that only informs

- **WHEN** the Air Quality table shows PM2.5
- **THEN** the "× guideline" column has no sort button and no `aria-sort`

### Requirement: Missing values in the ranking

A missing value and a missing rank SHALL be shown as an em dash, never as zero or an empty cell.

#### Scenario: Place without a value

- **WHEN** a place has no value for a column, or no rank for the active measure
- **THEN** that cell shows an em dash
