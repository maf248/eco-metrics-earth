## MODIFIED Requirements

### Requirement: Water-type discriminator on the product contract

`WaterFootprintProduct` SHALL carry a required field `waterType: WaterFootprintWaterType` declaring the measurement scope of `waterFootprintLiters`. `WaterFootprintWaterType` SHALL be the union `'blue' | 'green-blue' | 'green-blue-grey' | 'lifecycle-onsite' | 'lifecycle-total'`, exported from `@eco-metrics/shared` together with a `waterFootprintWaterTypeLabels: Record<WaterFootprintWaterType, string>` display map (`'Blue water'`, `'Green + blue'`, `'Green + blue + grey'`, `'Life cycle (on-site)'`, `'Life cycle (total)'`).

`green-blue` is the scope of studies that count rainwater and blue water but no pollution: the dataset SHALL use it for the cup of coffee, the pair of leather shoes and the A4 sheet of paper.

The field is required, not optional: a new dataset entry that omits its measurement scope SHALL fail to compile.

#### Scenario: Every dataset entry declares a scope

- **GIVEN** the static dataset
- **WHEN** it is parsed as `WaterFootprintProduct[]`
- **THEN** every entry has a `waterType` that is one of the five union members

#### Scenario: Omitting waterType is a compile error

- **GIVEN** a developer adds a product entry without `waterType`
- **WHEN** `npx nx build shared` or `npx nx build api` runs
- **THEN** TypeScript reports a missing-property error

#### Scenario: Labels are available to consumers

- **WHEN** the web app imports `waterFootprintWaterTypeLabels` from `@eco-metrics/shared`
- **THEN** each of the five members resolves to its human-readable label
