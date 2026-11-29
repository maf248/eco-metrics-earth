## ADDED Requirements

### Requirement: The IUCN category palette and the endangered species conventions are recorded

`docs/design-system.md` SHALL gain an "IUCN Red List categories (light / dark)" subsection under Color Palettes with the eight `--iucn-*` tokens (role, light and dark hex), their derivation from the sequential heat ramp, the validation method and results (lightness gaps, adjacent-pair delta E x 100 under protanopia, deuteranopia and tritanopia, DD separation, contrast against the surface) and every recorded exception, and the rule that identity is never carried by color alone. It SHALL also gain an "Endangered species page" conventions subsection recording as decided: the five-block order with one provider state for the three GBIF blocks (one stale notice, one unavailable state under one heading); full-number key figures; the donut with an always-visible legend table and a minimum slice angle; the sorted group bars with a measure toggle and the asterisk rule for groups with under 80% of their described species assessed; the percent-threatened formula and its note; the Living Planet Index with a legend-toggled set of regions that is unselected by default and why the muted role is not used; the fixed-year map with a visible year notice, no slider, the fixed class breaks per measure and the total-only-with-four-values rule; and the "counts are not rates" note. The Visualization Heuristics table and the Chart rules SHALL NOT change.

#### Scenario: Palette is findable and complete

- **WHEN** `docs/design-system.md` is read
- **THEN** the subsection lists the eight tokens with light and dark values matching `globals.css`, the validation results and the recorded exceptions, and states nothing about them as pending

#### Scenario: Conventions are findable

- **WHEN** a reader looks up how the endangered species page treats the LPI regions, the percent-threatened formula, the asterisk groups or the map's year
- **THEN** `docs/design-system.md` states each as decided

#### Scenario: Multi-provider section updated

- **WHEN** the "Degraded provider states" and "Multi-provider pages" sections are read
- **THEN** they mention the endangered species page as a second multi-provider page and the shared state of the three GBIF blocks

### Requirement: Endangered species data source docs, roadmap, AGENTS and READMEs are updated

`docs/data-sources/endangered-species.md` SHALL list as in use the GBIF IUCN Red List checklist (dataset key, DOI, CC BY 4.0, the ten requests, the verified taxon keys per group and how to re-verify them, the percent-threatened formula), the OWID Living Planet Index (chart, columns, origin, license, trademark note, the codeless regions and how they are requested) and the World Bank indicators (ids, 2022 only, CC BY 4.0, sources, definition); SHALL record the licensing rationale (IUCN's general terms forbid commercial use, this dataset is published by IUCN on GBIF under CC BY 4.0, the dataset license applies, the residual risk) and SHALL list as discarded for commercial use the IUCN Red List API v4, IUCN Spatial Data, Protected Planet/WDPA, OWID's IUCN-derived counts and the Red List Index (with the reasons). `ROADMAP.md` SHALL update the endangered-species rows of the status text and of the coverage matrix to the providers actually used, move the IUCN entries of the discarded list to the new reasoning, add the Red List Index and OWID's IUCN counts to the discarded list, and update the "Datos reales" status line and the action plan, in the document's language, with no item IDs added, no ID renumbering needed and no reference to a roadmap item ID in any OpenSpec artifact. `AGENTS.md` SHALL list the new provider modules, the `endangered-species` module, the new shared file, the new web files and the "E2E never reaches live providers" note SHALL cover the GBIF and World Bank fixture routes, their base URLs and the query-aware GBIF routing. `README.md`, `apps/api/README.md`, `apps/web/README.md`, `packages/shared/README.md`, `apps/api/.env.example` and the environment tables SHALL list the new variables, modules and files.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/endangered-species.md` is read
- **THEN** it lists GBIF, OWID and the World Bank as in use, explains the licensing rationale, and marks IUCN API v4, IUCN Spatial Data, Protected Planet, OWID IUCN counts and the Red List Index as not commercial-safe

#### Scenario: Roadmap

- **WHEN** `ROADMAP.md` is read
- **THEN** the endangered-species row of the matrix names GBIF, OWID and the World Bank, the discarded list includes the Red List Index and OWID's IUCN counts, the "Datos reales" status counts 8 of 12 categories with data, and no `Pxx`, `Dxx` or `Ixx` ID is added or renumbered

#### Scenario: AGENTS.md

- **WHEN** `AGENTS.md` is read
- **THEN** its structure tree lists the `gbif` and `world-bank` provider modules, the `endangered-species` module and its three endpoints, `endangered-species.ts` in the shared package and the `endangeredSpecies*` web files and components, and its fixture-server note covers the new routes

#### Scenario: Env docs and READMEs

- **WHEN** `.env.example`, `README.md` and `apps/api/README.md` are read
- **THEN** `GBIF_BASE_URL`, `GBIF_CACHE_TTL_SECONDS`, `WORLD_BANK_BASE_URL` and `WORLD_BANK_CACHE_TTL_SECONDS` are listed and the env docs test passes

#### Scenario: Other docs

- **WHEN** any list of live categories, providers or data sources in the docs is read
- **THEN** it includes the new category and providers, cross-links stay valid and `CHANGELOG.md` is untouched
