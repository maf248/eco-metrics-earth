# Spec Delta

## ADDED Requirements

### Requirement: Wildfire wire types

The shared package SHALL export the category `wildfires` and the types of the four wildfire payloads, documenting units, first index, and `null` as "no value".

#### Scenario: Types are shared

- **WHEN** the API and the web import the wildfire types from `@eco-metrics/shared`
- **THEN** both compile against the same definitions

#### Scenario: Navigation order

- **WHEN** the `ECO_CATEGORIES` values are listed
- **THEN** `wildfires` comes right after `deforestation`
