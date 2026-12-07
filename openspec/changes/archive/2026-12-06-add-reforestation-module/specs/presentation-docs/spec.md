## ADDED Requirements

### Requirement: The reforestation conventions are recorded

`docs/design-system.md` SHALL gain a "Reforestation page" subsection recording as decided the page order and the derived or cited figures, the stacked area with its `Million hectares | % of forest` toggle and unit switch, the period selector (periods, never bare years), a country selector per section, the stacked expansion bars and why the World row is never shown, the pledge meter with a target marker, and diverging gain and loss bars on existing tokens.

#### Scenario: Conventions are findable

- **WHEN** a reader looks up how the page stacks planted and natural forest, labels periods, draws gains and losses or shows a pledge target
- **THEN** `docs/design-system.md` states each as decided

### Requirement: Exceptions and rules of the reforestation page are recorded

The same subsection SHALL record the data-following axis of the mangrove extent as an exception to the zero baseline rule, the rule that cited figures from non-open sources are credited next to the figure and in the catalog but never in structured data, and that the site has no placeholder category left, with the static params fallback.

#### Scenario: Exception recorded

- **WHEN** the design system is read
- **THEN** the mangrove axis exception and the non-open source rule are stated

### Requirement: The design system stays consistent

The Visualization Heuristics table, the Chart rules and the color tokens SHALL NOT change, the "Multi-provider pages" and "Degraded provider states" sections SHALL mention the reforestation page, and no item marked pending SHALL be settled.

#### Scenario: Nothing pending is settled

- **WHEN** the design system is read after the change
- **THEN** no item it marked pending changed state and no color token was added

### Requirement: The reforestation data source doc is rewritten

`docs/data-sources/reforestation.md` SHALL list the sources in use with identifiers, endpoints, verification dates and license evidence, and the discarded sources with reasons, and SHALL NOT call the category a placeholder.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/reforestation.md` is read
- **THEN** it lists the sources in use with licenses and verification dates and the discarded sources

### Requirement: The reforestation data source doc records the caveats

The doc SHALL record the finding that the OWID World row is the sum of reporting countries, the FRA period mapping, what expansion, afforestation, restoration and tree cover gain each measure, the Global Mangrove Watch identifier finding, the load measurements that made it a bundled dataset, the `gain - loss` finding and its rule, the FAOSTAT measured parse, the UNEP report access and figure discrepancies, the known gaps and how to update the Potapov and mangroves files.

#### Scenario: Caveats

- **WHEN** the doc is read
- **THEN** it has the World-row finding, the period mapping, the Global Mangrove Watch UUID finding and the 10-run load measurements

#### Scenario: UNEP record

- **WHEN** the UNEP entry is read
- **THEN** it records the 403 of the primary report, the two secondary sources, the values they agree on and the dropped regional values

### Requirement: Roadmap and cross-references are updated

`docs/data-sources/deforestation.md` SHALL cross-reference the reforestation doc, and `ROADMAP.md` SHALL state 12 of 12 categories with data and remove the pending reforestation block and the recommended-order item about it, renumbering the ordered list, in the document's language, with no item ID referenced in any OpenSpec artifact.

#### Scenario: Roadmap

- **WHEN** `ROADMAP.md` is read
- **THEN** the status says 12 of 12, the pending block and its recommended-order item are gone, the list is continuous and no `Pxx`, `Dxx` or `Ixx` ID is added

### Requirement: Architecture, AGENTS and READMEs are updated

`docs/architecture.md` SHALL show the module, the FAOSTAT provider, the OWID link and the bundled files; `AGENTS.md` SHALL list the module and endpoints, the provider, shared type file, web files, the two generators and the monthly mangrove check, eight health indicators, fixture folders and the no-placeholder note; the READMEs SHALL list the endpoints, the two environment variables and the generator commands; `CHANGELOG.md` SHALL be untouched.

#### Scenario: Architecture diagram

- **WHEN** the Mermaid diagram is read
- **THEN** it includes the reforestation module, FAOSTAT, the OWID link and the bundled data including the mangroves file

#### Scenario: AGENTS.md and environment

- **WHEN** `AGENTS.md`, the READMEs and `.env.example` are read
- **THEN** every list of live categories, providers, health indicators, fixtures and environment variables includes the reforestation additions
