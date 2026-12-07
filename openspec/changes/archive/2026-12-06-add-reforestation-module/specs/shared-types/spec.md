## ADDED Requirements

### Requirement: Reforestation wire types

`packages/shared/src/lib/reforestation.ts` SHALL export from the package root the types `ForestCompositionData`, `ForestCompositionEntity`, `ForestExpansionData`, `ForestExpansionPeriod`, `ForestExpansionEntity`, `MangrovesData`, `MangroveEntity`, `MangroveRestoration`, `RestorationData`, `CitedFigure` and `TreeCoverChangeData`, and the constant `FOREST_EXPANSION_PERIOD_IDS`.

#### Scenario: Types are importable from both apps

- **WHEN** `ForestExpansionData` is imported from `@eco-metrics/shared` in the API and the web app
- **THEN** both type-check

#### Scenario: Period constant

- **WHEN** the package root is inspected
- **THEN** `FOREST_EXPANSION_PERIOD_IDS` lists `1990-2000`, `2000-2010`, `2010-2015`, `2015-2020` and `2020-2025` in that order

#### Scenario: Envelope typing

- **WHEN** `ApiResponse<MangrovesData>` is used
- **THEN** its `data` is typed as `MangrovesData` and `meta` as the response metadata

### Requirement: Reforestation types document their units and nulls

The types SHALL carry English doc comments on units (hectares, hectares per year, square kilometres), year alignment (index `i` is `startYear + i`), `null` meaning "no value" and never zero, the absence of a World entity in the expansion payload, and that derived values (natural expansion, shares, growth, net mangrove change) are not carried.

#### Scenario: Restoration type has no regional values

- **WHEN** `RestorationData` is inspected
- **THEN** its pledges figure has no regional, marine or freshwater field
