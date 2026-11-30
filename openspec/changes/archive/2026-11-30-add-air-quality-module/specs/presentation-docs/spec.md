## ADDED Requirements

### Requirement: The air quality conventions are recorded

`docs/design-system.md` SHALL record the `guideline` ramp with its validation, the class cuts and names, the playback control and the conventions of the air quality page. `docs/data-sources/air-quality.md` SHALL list the sources in use with their licenses, what is computed, how to update the static files and the discarded sources with reasons. `ROADMAP.md`, `AGENTS.md` and the READMEs SHALL list the new module, endpoints, files, script and workflow, with no roadmap ID added.

#### Scenario: Design system

- **WHEN** `docs/design-system.md` is read
- **THEN** it has the `guideline` ramp and an air quality section, and states nothing about them as pending

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/air-quality.md` is read
- **THEN** it lists SatPM, CEDS, AQLI and McDuffie et al. as in use, explains why AQLI 2025 is used, and marks IHME/GBD, the WHO database, Open-Meteo and OpenAQ as not used with the reason
