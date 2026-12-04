## ADDED Requirements

### Requirement: The plastic pollution conventions are recorded

`docs/design-system.md` SHALL gain a "Plastic pollution page (use, waste, leakage, countries and outlook)" conventions subsection recording as decided: the order (intro sentence, three key figures, five sections each a card with its own provider state; four from one bundled dataset, which are always fresh, and one live); the intro and key figures as numbers only, each derived from its own section; the single definition of "leaked to nature" (macroplastics plus microplastics, shown with both parts, and why the OECD's historical mismanaged-and-littered series is not used); littered waste folded into "mismanaged or littered"; the funnel strip as an ordered list of five steps and why it is not an ECharts funnel; the region selector as a labelled native `<select>` (World default, 15 OECD regions with readable names, its own state per section, live region, 44 px target) and why the use breakdown and the outlook have none; the 100% stack with a text legend and last-bar value labels so color is never the only signal, and its `plasticFates` palette (existing tokens, searched on its own because the four fates of the waste treatment palette collapse under red-green color blindness) with the validation numbers over every pair in both themes and every color vision view; the zero baseline of the use, stock and outlook charts as the same deliberate exception as the sea ice extent; the choropleth's two fixed class sets (per person: 1, 5, 10, 15 kg; total: 10, 100, 500, 1,000 kt) with the counts per class they were chosen from, the yellow to red sequential ramp shared with the CO2 map and the thin 1 to 5 kg class explained by the bimodal distribution; per person as the map's default and the note that the Cottom et al. estimate also counts plastic burned in the open; the methodology note carrying the one Kaandorp et al. figure; and the `RelatedCategoryLinks` pattern. The Visualization Heuristics table, the Chart rules and the color tokens SHALL NOT change, the "Multi-provider pages" and "Degraded provider states" sections SHALL mention the plastic pollution page, and no item marked pending SHALL be settled.

#### Scenario: Conventions are findable

- **WHEN** a reader looks up how the plastic pollution page defines leakage, folds littered waste, classes its map, selects a region or links to related categories
- **THEN** `docs/design-system.md` states each as decided

#### Scenario: Nothing pending is settled

- **WHEN** the design system is read after the change
- **THEN** no item it marked pending changed state and no color token was added

### Requirement: Plastic pollution data source docs, roadmap, architecture, AGENTS and READMEs are updated

`docs/data-sources/plastic-pollution.md` SHALL be left in the `presentation-docs` shape: the sources in use (OECD flows with their identifiers and the endpoint pattern, Cottom et al. through OWID with the chart default tab finding, Lebreton et al. and Kaandorp et al. as cited figures, each with license, verification date and how it was checked), a "Computed by eco-metrics earth" section (the World sum of the 15 regions, the mismanaged plus littered fold, the macro plus micro leakage total and why the historical `PL_MLW` is not used, with the evidence of the design), the known gaps and caveats, an "Updating the dataset" section (the generator command, the monthly check and what to review) and the discarded sources with reasons, including the deferred microplastics and the unused `DSD_PL_2019` and polymer breakdown; its status line SHALL no longer say the category is a placeholder. `ROADMAP.md` SHALL update the plastic-pollution row of the pending categories table (removed, since the category has data) and the "real data" status line to 11 of 12 categories with only `reforestation` pending, in the document's language, with no item IDs added, no ID renumbering needed and no reference to a roadmap item ID in any OpenSpec artifact. `docs/architecture.md` SHALL show the module, its bundled files, the OWID dependency and the monthly check in its Mermaid diagram. `AGENTS.md` SHALL list the `plastic-pollution` module and its five endpoints, `plastic-pollution.ts` in the shared package, the `plasticPollution*` web files and components, the generator and check scripts and the new workflow under the CI/CD gates. `README.md`, `apps/api/README.md`, `apps/web/README.md` and `packages/shared/README.md` SHALL list the new endpoints and the generator command; no environment variable is added.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/plastic-pollution.md` is read
- **THEN** it lists the sources in use with their licenses and verification dates, the computed values with their evidence, the gaps, how to update the dataset and the discarded sources, and does not say the category is a placeholder

#### Scenario: Roadmap

- **WHEN** `ROADMAP.md` is read
- **THEN** the plastic-pollution row is gone from the pending table, the real-data status counts 11 of 12 categories, and no `Pxx`, `Dxx` or `Ixx` ID is added or renumbered

#### Scenario: Architecture diagram

- **WHEN** the Mermaid diagram of `docs/architecture.md` is read
- **THEN** it includes the plastic pollution module, its bundled data and the OWID link

#### Scenario: AGENTS.md

- **WHEN** `AGENTS.md` is read
- **THEN** its structure tree lists the new module, files and scripts and the CI/CD gates list the plastic pollution data check workflow

#### Scenario: Other docs

- **WHEN** any list of live categories, providers or data sources in the docs is read
- **THEN** it includes the new category, cross-links stay valid and `CHANGELOG.md` is untouched
