# Spec Delta

## ADDED Requirements

### Requirement: Current indicator ids of a chart

The OWID client SHALL return the current indicator id of each column of a chart, read from the metadata of that chart, for datasets that OWID republishes under new ids. It SHALL validate the slug, cache the answer like the other reads and raise the typed errors of the client.

#### Scenario: Ids by column

- **GIVEN** the metadata of a chart with the columns `area_ha` and `share_area_ha`
- **WHEN** its indicator ids are requested
- **THEN** the result maps each column name to a positive integer id

#### Scenario: The provider republishes the dataset

- **GIVEN** the chart metadata names a new id after the cache expires
- **WHEN** the ids are requested again
- **THEN** the new id is returned

#### Scenario: Malformed metadata

- **GIVEN** metadata without columns or with a non-numeric id
- **WHEN** the ids are requested
- **THEN** a parse error naming the chart is thrown
