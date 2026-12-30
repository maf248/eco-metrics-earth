# Spec Delta

## ADDED Requirements

### Requirement: The wildfires conventions are recorded

`docs/design-system.md` SHALL record the conventions of the wildfires page: figures without conclusions, the class limits of the map, the band of earlier years in the year so far, the single world bar of what burns, and the incomplete year shown only in its own section.

#### Scenario: Conventions are found

- **WHEN** a reader looks up the wildfires page in the design system
- **THEN** the five conventions are stated there

### Requirement: Wildfires source doc, roadmap and structure docs are updated

`docs/data-sources/wildfires.md` SHALL list the charts in use, license evidence with its verification date, known limits and discarded series. The roadmap SHALL drop wildfires from the planned categories, and the architecture, `AGENTS.md` and READMEs SHALL include the module.

#### Scenario: Docs match the code

- **WHEN** the docs are read after the change
- **THEN** every list of live categories, endpoints and fixtures includes wildfires, and the roadmap says 13 of 13 categories with data
