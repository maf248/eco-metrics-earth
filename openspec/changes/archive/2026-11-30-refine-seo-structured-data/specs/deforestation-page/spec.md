## MODIFIED Requirements

### Requirement: Structured data

The page SHALL declare one schema.org `Dataset` in JSON-LD named "Forest area and tree cover loss by country", built from the sections present: temporal coverage from the earliest start year to the latest end year, one `variableMeasured` per present section (forest area, forest area share of land, tree cover loss by driver), and `isBasedOn` through `buildSourceWork` for the provider's dataset and the origin of each present section. A section that is unavailable SHALL contribute nothing.

#### Scenario: Both sections present

- **WHEN** the page renders with both sections
- **THEN** one `Dataset` block lists coverage 1990 to the latest year, three measured variables and the Our World in Data, FAO and WRI sources

#### Scenario: One section present

- **GIVEN** only the forest area section is present
- **WHEN** the page renders
- **THEN** the JSON-LD has no tree cover loss variable or source
