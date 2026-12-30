# presentation-docs Specification

## Purpose

Defines the documentation that governs how data is presented in `apps/web`: `docs/design-system.md` as the single source of truth for theming, palettes, typography, spacing, visualization heuristics and accessibility, and `docs/technical/libraries.md` as the research catalogue of charting/mapping/table candidates. Also defines who reads them and when, and that they outrank an agent's general knowledge.

## Requirements

### Requirement: Design system doc exists and declares its own authority

`docs/design-system.md` SHALL exist and contain, at minimum, the following sections, each populated with real, currently-true content where the fact already exists in the codebase or has been decided, and explicitly marked as pending where it has not:

- Purpose
- Theme rules (class-based `.dark`, Tailwind v4, current token approach)
- Categorical, sequential, and divergent color palettes for light and dark themes (each one either recorded with its light/dark values and validation method, or marked pending)
- Typography
- Spacing
- Visualization heuristic table
- Accessibility
- Presentation stack (the decided libraries and their usage rules, with anything still undecided marked pending)

#### Scenario: Doc has all required sections

- **GIVEN** `docs/design-system.md`
- **WHEN** the document is read
- **THEN** all eight sections listed above are present as headings, in order

#### Scenario: Doc states that it outranks an agent's general knowledge

- **GIVEN** `docs/design-system.md`
- **WHEN** its Purpose section is read
- **THEN** it states that the document takes precedence over an agent's general knowledge
- **AND** it identifies `docs/technical/libraries.md` as research rather than decisions

#### Scenario: Presentation stack section is marked pending

- **GIVEN** `docs/design-system.md`
- **WHEN** the "Presentation stack" section is read
- **THEN** every library category it has not decided (charts, maps, or tables) is marked pending
- **AND** it references `docs/technical/libraries.md` as the source of the eventual decision

#### Scenario: Presentation stack section records the decision

- **GIVEN** `docs/design-system.md`
- **WHEN** the "Presentation stack" section is read
- **THEN** it names Apache ECharts 6 as the library for charts and maps
- **AND** it marks the table library as pending
- **AND** it references `docs/technical/libraries.md` for the evidence behind the decision

### Requirement: Presentation facts live in the design system doc

The presentation-relevant facts about the codebase SHALL be recorded in `docs/design-system.md` as the single source of truth, and SHALL NOT be duplicated into agent definitions or component comments. Every copy is a place that can drift out of sync with the codebase silently, while still reading as authoritative.

The facts recorded in `docs/design-system.md` SHALL include:

- `apps/web` uses Next.js 16 (App Router), React 19, and Tailwind CSS v4.
- Dark mode is class-based: `apps/web/src/app/globals.css` declares `@custom-variant dark (&:where(.dark, .dark *))`, and `ThemeProvider`/a blocking inline script toggle the `dark` class on `<html>`.
- Theming is expressed through semantic color tokens (see the `design-tokens` capability): raw custom properties on `:root`, overridden under `.dark`, and exposed through `@theme inline`, so a single utility per role covers both themes. The doc lists every token with its role and light/dark values, plus the documented `dark:` exceptions.
- Eco-category icon components in `apps/web/src/components/icons/` are intentionally multicolor with hardcoded fills; per the `light-mode-styling` capability, they MUST NOT be recolored or tinted per theme. Contrast fixes must add separation without altering the SVG's own colors.
- The project's SEO/accessibility baseline: semantic HTML, descriptive titles/meta descriptions, trailing-slash canonical URLs, and accessible markup verified via `@axe-core/playwright` E2E coverage.

#### Scenario: Design system doc records the current theming mechanism

- **GIVEN** `docs/design-system.md`
- **WHEN** its Theme Rules section is read
- **THEN** it describes theming as semantic color tokens declared in `globals.css` that switch value under `.dark`, consumed as single utilities
- **AND** it contains a token table (role, light value, dark value) and the list of remaining `dark:` exceptions

#### Scenario: Design system doc preserves the icon color constraint

- **GIVEN** `docs/design-system.md`
- **WHEN** its guidance on category icons is read
- **THEN** it states that eco-category icons keep their hardcoded multicolor fills and that contrast fixes must not recolor them

### Requirement: Visualization heuristics live in the design system doc

The heuristic table mapping data shape to presentation pattern SHALL be recorded in `docs/design-system.md`, independent of any specific charting/mapping/table library:

- Time series → line or area chart
- Composition (parts of a whole) → stacked bar or donut chart
- Per-country comparison → horizontal bar chart or choropleth map
- Rankings → sorted horizontal bar chart
- Browse/filter of many records → table

#### Scenario: Heuristic table is present and library-agnostic

- **GIVEN** `docs/design-system.md`
- **WHEN** its Visualization Heuristics section is read
- **THEN** all five data-shape-to-pattern mappings above are present
- **AND** no specific library name appears in the table

### Requirement: Library candidates are catalogued as research, not decisions

`docs/technical/libraries.md` SHALL catalogue the charting, mapping, and table library candidates for `apps/web`, the options that were ruled out and why, the technical constraints to verify before committing to any of them, and the evidence gathered when a decision was made. It SHALL be explicitly marked as research. Decisions SHALL be recorded only in the "Presentation Stack" section of `docs/design-system.md`, and no library from the catalogue SHALL be installed until that section records it as decided.

#### Scenario: Catalogue is marked as research

- **GIVEN** `docs/technical/libraries.md`
- **WHEN** the document is read
- **THEN** it states that it is research and that decisions live in the Presentation Stack section of `docs/design-system.md`
- **AND** it records, for each ruled-out option, the reason it was excluded

#### Scenario: No presentational library is installed while the stack is pending

- **GIVEN** the "Presentation Stack" section of `docs/design-system.md` marks a library category (charts, maps, or tables) as pending
- **WHEN** `apps/web/package.json` is inspected
- **THEN** it contains no library of that category from the catalogue

### Requirement: The workflow docs state who reads the presentation docs and when

`AGENTS.md` SHALL contain a section naming `docs/design-system.md` as the single source of truth for presentation and `docs/technical/libraries.md` as research, stating that `@coder` reads the design system before implementing a UI-bearing change and `@reviewer` audits against it, and stating that both documents outrank an agent's general knowledge. Because `CLAUDE.md` and `.opencode/agents/orchestrator.md` mirror the project's working rules, they SHALL carry a condensed form of the same rule.

#### Scenario: AGENTS.md states the reading obligations

- **GIVEN** `AGENTS.md`
- **WHEN** its presentation-docs section is read
- **THEN** it names both documents and what each one is for
- **AND** it states that `@coder` reads the design system before implementing a UI-bearing change
- **AND** it states that the docs outrank an agent's general knowledge

#### Scenario: Workflow mirrors stay synchronized

- **GIVEN** `AGENTS.md`, `CLAUDE.md`, and `.opencode/agents/orchestrator.md`
- **WHEN** their presentation rules are compared
- **THEN** none of them contradicts the others about which document is authoritative or who reads it

#### Scenario: A new presentation decision updates the design system

- **GIVEN** a change that establishes a new presentation convention
- **WHEN** the change is implemented
- **THEN** `docs/design-system.md` is updated in that same change rather than leaving the convention only in code

### Requirement: Chart and map conventions live in the design system doc

The conventions that make the chosen chart library fit the codebase SHALL be recorded in the Presentation Stack section of `docs/design-system.md`, so the first and every later chart follows them instead of re-deciding them:

- Chart colors come only from the chart and semantic tokens, delivered to ECharts as a theme built from the tokens; chart options never name a color.
- Charts are loaded lazily with a same-height skeleton, and their data is also available as a table or text equivalent.
- The jsdom testing setup the library requires is documented.

#### Scenario: Chart rules are present

- **GIVEN** `docs/design-system.md`
- **WHEN** its Presentation Stack section is read
- **THEN** it states that chart options carry no colors and that colors reach ECharts through a theme built from the tokens
- **AND** it states that charts load lazily with a skeleton of the same height
- **AND** it states that every chart is paired with a table or text equivalent of its data
- **AND** it documents the Jest configuration ECharts needs under jsdom

### Requirement: Country flags are a recorded presentation decision

`docs/design-system.md` SHALL record, in the Presentation Stack section, that country flags are rendered with the `flag-icons` package (MIT, exact version pinned in `apps/web`, SVG flags selected through CSS classes), never with emoji, and why (emoji flags render as two letters on Windows). It SHALL record the usage rules: the stylesheet is imported only by the flag component (so it loads only on pages that show flags); flags are decorative (`aria-hidden`) next to the country name; flags in long lists are rendered lazily because every rendered flag is a separate image request; World is shown with a monochrome globe icon, not a flag; flags are images and are not subject to the color-token rules. `docs/technical/libraries.md` SHALL catalogue the flag candidates with the measured weights of `flag-icons` (stylesheet size, number and total size of the 4:3 SVGs, the largest file) and mark alternatives not evaluated as such.

#### Scenario: Design system records the flags decision

- **GIVEN** `docs/design-system.md`
- **WHEN** its Presentation Stack section is read
- **THEN** it names `flag-icons` with its pinned version, states that emoji are not used and why, and lists the usage rules above

#### Scenario: Libraries catalogue records the research

- **GIVEN** `docs/technical/libraries.md`
- **WHEN** it is read
- **THEN** it lists `flag-icons` as chosen with its measured asset weights, and lists any other candidate as not evaluated

#### Scenario: Installed version matches the docs

- **WHEN** `apps/web/package.json` and `docs/design-system.md` are compared
- **THEN** the `flag-icons` version is identical and exact (no range)

### Requirement: Chart tokens and first-chart conventions are recorded as implemented

Once the categorical chart tokens are declared, `docs/design-system.md` SHALL state in the Color Palettes section that the first change that renders a chart adds the categorical tokens and the sequential ramp is added by the first change that uses it, that the categorical tokens are declared in `globals.css`, that the theme adapter reads them by name, and that `designTokens.test.ts` recognizes them as used. The Presentation Stack section SHALL record the conventions this change established beyond the chart rules: charts show one entity at a time with a selector scoped to the chart (no URL state), the searchable country combobox follows the WAI-ARIA combobox pattern with the keyboard model and touch-target sizes implemented, key figures are server-rendered text derived from the same payload as the chart, and the collapsible data table is the text equivalent required by chart rule 7. `docs/technical/libraries.md` SHALL record the result of exercising the first real chart in all five Playwright projects, closing the gate left open by the spike.

#### Scenario: Color Palettes no longer says "not declared yet"

- **GIVEN** `docs/design-system.md` after the change
- **WHEN** the Color Palettes section is read
- **THEN** it states the chart tokens are declared and consumed by the adapter, and no longer says they are pending

#### Scenario: Conventions are written down

- **WHEN** the Presentation Stack section is read
- **THEN** it documents the chart-scoped selector without URL state, the combobox keyboard model, server-rendered key figures and the data table as the chart's text equivalent

#### Scenario: Five-project gate is recorded

- **GIVEN** `docs/technical/libraries.md`
- **WHEN** the section on remaining gates is read
- **THEN** it states the outcome of the chart interaction run across the five Playwright projects

### Requirement: Anomaly chart conventions are recorded in the design system

`docs/design-system.md` SHALL record, in the Presentation Stack section, the conventions the global temperature page establishes: anomalies are shown with an explicit sign and the real minus sign U+2212 in key figures, tooltips, tables and axes (2 decimals in text, at most 1 on the axis); a chart of values relative to a baseline draws a labelled reference line at zero in theme colors; a single-measure chart has no toggle; the anomaly line uses one categorical color, and encoding polarity with color (the divergent palette) remains pending; a source-credit line required by an upstream licence is rendered next to the data attribution from the API's payload. Chart rule 3 SHALL list the mark line among the modules every chart page registers. The statement that charts register line, grid, tooltip, legend and aria SHALL be updated accordingly. `docs/technical/libraries.md` SHALL record the measured gzipped cost of the mark line component and that the global temperature page is the second chart page.

#### Scenario: Conventions are written down

- **WHEN** the Presentation Stack section is read
- **THEN** it documents signed U+2212 formatting, the labelled zero reference line, the no-toggle rule for single-measure charts and the upstream credit line

#### Scenario: Divergent palette stays pending

- **WHEN** the Color Palettes section is read
- **THEN** the divergent palette is still marked pending and no divergent token is declared

#### Scenario: Registered modules are accurate

- **WHEN** chart rule 3 is read
- **THEN** it names the mark line among the registered modules

#### Scenario: Libraries catalogue records the cost

- **WHEN** `docs/technical/libraries.md` is read
- **THEN** it states the measured gzipped size added by registering the mark line component

### Requirement: Long-run chart conventions are recorded

`docs/design-system.md` SHALL additionally record: the confidence band technique (stacked invisible base plus low-opacity interval, series color through the theme, opacity only in the option); the rule that a reference threshold such as 1.5 °C is drawn as a labelled reference line and explained in text; below-the-fold charts render when they scroll into view (chart rule 5, now implemented by `RenderWhenVisible`); and that each upstream origin of a dataset is credited next to the chart it feeds, with license links and the notice text the license asks for, taken from the API.

#### Scenario: Conventions are written down

- **WHEN** the Presentation Stack section is read
- **THEN** it documents the confidence band technique, labelled threshold lines, the lazy below-the-fold rule and the origin credit next to the chart

### Requirement: The energy mix palette and composition-chart conventions are recorded

`docs/design-system.md` SHALL record, in the same change that introduces them: (1) under Color Palettes, a new "Energy mix (light / dark)" table listing the eight `--energy-*` tokens in stacking order (coal, gas, oil, nuclear, hydro, wind, solar, bioenergy & other renewables) with their hue, semantic role and light and dark hex values, and the statement that the palette is semantic, separate from `--chart-1…8`, used for electricity sources only, read by the theme adapter by name (`palette="energyMix"`), not mapped in `@theme inline`, and assigned in this fixed order, never cycled or reordered; (2) the validation method and its results: the same checks as the categorical palette (OKLCH lightness band and chroma floor, adjacent-pair OKLab ΔE×100 under protanopia/deuteranopia/tritanopia simulation and unsimulated, WCAG contrast against the real surfaces), the thresholds used, the measured worst adjacent-pair values per theme, the deliberate exceptions (the neutral chroma of coal, the wider lightness band that charcoal and amber need, contrast below 3:1 for gas, wind and solar on white) and the known limitation that non-adjacent pairs are not separated by colour alone; (3) under Presentation Stack, the composition-chart conventions: a stacked area and a donut share one palette and one source order; every source is always present in the option so colour follows the entity; stacked areas are opaque so rendered colours equal the validated ones; the percentage axis is fixed to 0-100; the donut shows the selected country's latest year with no year selector, is deferred with `RenderWhenVisible` and registers the pie chart where it is used; a text table accompanies each chart (the year table follows the measure toggle); a missing value is `null`, shown as a gap, a dash or "No data" and never as zero; the measure toggle is the generic `MeasureToggle`; and the wrap-around neighbour of a donut (last source next to first) is part of the palette validation. The "few charts per page" rule SHALL be restated with this page as an example of two charts, one deferred.

#### Scenario: The energy palette table matches the stylesheet

- **WHEN** the "Energy mix" table in `docs/design-system.md` is compared with the `--energy-*` declarations in `globals.css`
- **THEN** both contain the same eight names with the same light and dark values, in the same order

#### Scenario: Validation results are recorded

- **WHEN** the Color Palettes section is read
- **THEN** it states the thresholds, the worst adjacent-pair ΔE under each simulated deficiency and unsimulated, in light and dark, and the recorded exceptions

#### Scenario: Composition conventions are findable

- **WHEN** the Presentation Stack section is read
- **THEN** it states that stacked areas are opaque, that the percentage axis is 0-100, that every source is always present in the option, that the donut registers `PieChart` where it is used, and that missing values are never drawn as zero

#### Scenario: The doc stays the single source of truth

- **WHEN** the design-system doc is read after this change
- **THEN** it does not mark the energy mix palette as pending and does not contradict the categorical palette section

### Requirement: The stale notice and unavailable state patterns are recorded

`docs/design-system.md` SHALL document, in the same change that introduces them: the three warning tokens in the Color Tokens table (with contrast ratios); the stale notice pattern (banner above the section content, copy, `role="status"`, shown only between the silent and unavailable thresholds, date through the UTC formatter); the unavailable state pattern (replaces only the section content, header and source attribution stay, neutral tone with the warning icon rather than error red, `role="status"` not `alert`, no retry button because ISR retries server-side, optional last-retrieved line only when a date is known); and the default thresholds (7 and 30 days) with the note that a category may override them in the page registry.

#### Scenario: Tokens and patterns are present

- **WHEN** `docs/design-system.md` is read
- **THEN** it lists `warning-surface`, `warning-line` and `warning-fg`, and has sections for the stale notice and the unavailable state with the rules above

#### Scenario: Thresholds are recorded

- **WHEN** the document is searched for the thresholds
- **THEN** it states the 7-day and 30-day defaults and the per-category override

### Requirement: World map conventions are recorded in the design system

`docs/design-system.md` SHALL record, as implemented: the sequential palette as a five-step yellow-to-red ramp with its light and dark values, validation results and recorded exceptions (multi-hue by decision; light low end below 2:1, compensated by outlines, legend and table); the no-data color; the map geometry decision (pre-projected hybrid Natural Earth asset generated by a script, codes resolved at generation time); that the map box takes the map's own aspect ratio because ECharts stretches a map to a box with all four sides set; the map controls by viewport; inert no-data regions; the HTML legend with labels under swatches; and the year slider and ranking table patterns. `docs/technical/libraries.md` SHALL record the map questions as closed with the spike evidence. The roadmap SHALL no longer list the world map item.

#### Scenario: Nothing about maps is pending

- **WHEN** a reader looks up the map geometry source, resolution, crosswalk, delivery or the no-data fill
- **THEN** `docs/design-system.md` states each as decided and `docs/technical/libraries.md` holds the evidence

### Requirement: The multi-provider page and overlay conventions are recorded

`docs/design-system.md` SHALL record, in the same change, the presentation decisions this change establishes.

#### Scenario: Chart conventions

- **WHEN** `docs/design-system.md` is read
- **THEN** it documents the muted series role (token, opacity, series flag), the multi-year overlay chart (muted and silent earlier years, highlighted current and record years, dashed climatology, legend limited to highlighted series plus a sentence for the grey lines, no symbols) and the pH marker-plus-line convention with the reason its value axis does not start at zero

#### Scenario: Page conventions

- **WHEN** `docs/design-system.md` is read
- **THEN** it documents per-section degraded states on a multi-provider page (stale notice per section, unavailable state under the section's own heading, one shared state for the key figures and chart fed by the same provider), date-keyed tables (`RowDataTable`) with the bounded daily table and its note, the region and depth toggles as `MeasureToggle`, and the end date derived from the data for a non-current feed

#### Scenario: Degraded-states intro

- **WHEN** the "Degraded provider states" section is read
- **THEN** it no longer says OWID is the only provider-backed source, and no color literal appears for the new decisions

### Requirement: Structure and recipe docs reflect the new providers

`AGENTS.md` SHALL describe the new modules and the multi-provider recipe.

#### Scenario: AGENTS.md

- **WHEN** `AGENTS.md` is read
- **THEN** its structure tree lists the two provider modules, `common/envelope/`, the ocean-health folders and `RowDataTable`, its "E2E never reaches live providers" note covers the Copernicus and NOAA LSA fixture routes, and its recipe mentions sectioned pages for multi-provider categories

### Requirement: Data source docs and roadmap matrix are updated

`docs/data-sources/ocean-health.md` and the ocean-health row of the `ROADMAP.md` coverage matrix SHALL name the providers actually used.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/ocean-health.md` is read
- **THEN** it lists Copernicus Climate Pulse, the four OWID charts and NOAA LSA as in use, notes that OWID `sea-level` stops at 2020-Q4 and `coral-bleaching-events` at 2016, and marks the FAO fish-stock charts (CC BY-NC-SA) and Sea Around Us (CC BY-NC) as not commercial-safe

#### Scenario: Roadmap matrix row

- **WHEN** the provider coverage matrix of `ROADMAP.md` is read
- **THEN** the ocean-health row names the three providers used and the initial metrics, in the document's language, with no item IDs added

#### Scenario: Other docs

- **WHEN** `README.md`, `apps/web/README.md` and `docs/data-sources/*` are read
- **THEN** any list of live categories, providers or data sources includes the new ones, cross-links stay valid, and `CHANGELOG.md` is untouched

### Requirement: The divergent palette and the deforestation conventions are recorded

`docs/design-system.md` SHALL replace the pending "Divergent" subsection with the implemented palette: the seven `--chart-div-*` tokens with light and dark values, the class breaks of the forest change map (below -50, -50 to -25, -25 to -5, -5 to +5, +5 to +25, +25 to +50, +50 or more, in percent), the validation results and recorded exceptions, and the rule that polarity encoded by color is always doubled by signed legend text, signed tooltip and a signed table. It SHALL record, as implemented: the map without a year slider for a single comparison; the line chart whose value axis follows the data with a subtitle saying so (chart rule 12); the stacked bar chart of seven drivers on the semantic `treeCoverLoss` palette in a fixed order, with its validation numbers and exceptions; the unit scaling rule (million hectares on axes and key figures, thousand hectares in tables, never mixed inside one column); the ranking's percentage threshold (ranked only above a first-year minimum, others listed after with a dash in the rank); the `null` is not zero rule applied to blank drivers; and the rule that a page built on two sources of different measures says so and never combines them. The text that called the divergent palette pending SHALL be removed everywhere in the document.

#### Scenario: Nothing about the divergent palette is pending

- **WHEN** `docs/design-system.md` is searched for "Pending" near the divergent palette
- **THEN** the subsection documents the tokens, breaks, validation and exceptions and states nothing as pending

#### Scenario: Token table matches the declarations

- **WHEN** the divergent token table is compared with `globals.css`
- **THEN** every `--chart-div-*` token is listed with its light and dark values

#### Scenario: Deforestation conventions are findable

- **WHEN** a reader looks up how the deforestation page scales units, ranks percentages or labels the tree cover loss drivers
- **THEN** `docs/design-system.md` states each as decided

### Requirement: Deforestation data source docs, roadmap and READMEs are updated

`docs/data-sources/deforestation.md` SHALL list the sources in use (FAO FRA 2025 and the GFW tree cover loss by dominant driver, both through the OWID charts `forest-area-km`, `forest-area-as-share-of-land-area` and `tree-cover-loss-by-dominant-driver`), SHALL replace the statement that Global Forest Watch is non-commercial with the per-dataset facts (the WRI and Google DeepMind tree cover loss drivers dataset and the Hansen/UMD tree cover loss are CC BY 4.0; other GFW datasets may carry other licenses and must be checked individually), SHALL record why `annual-deforestation` and `annual-change-forest-area` are not used, and SHALL note that the share chart reaches back to the year 1000 and is restricted to 1990 onwards. `ROADMAP.md` SHALL no longer list deforestation among the pending categories, SHALL state 7 of 12 categories with real data, SHALL update the provider coverage matrix row of deforestation and the count of categories remaining, with no item IDs added. The Postman OWID collection SHALL include requests (CSV and metadata) for `forest-area-as-share-of-land-area` and `tree-cover-loss-by-dominant-driver`, and the existing `forest-area-km` requests SHALL keep working. `README.md`, `apps/web/README.md`, `apps/api/README.md`, `packages/shared/README.md`, the `AGENTS.md` structure tree and any list of live categories, providers or fixtures SHALL include the new module, shared types, components and fixtures; `CHANGELOG.md` SHALL be untouched.

#### Scenario: Licence statement is corrected

- **WHEN** `docs/data-sources/deforestation.md` and `docs/data-sources/reforestation.md` are read
- **THEN** neither states that Global Forest Watch data is non-commercial as a blanket rule, and both say licenses are per dataset

#### Scenario: Roadmap status

- **WHEN** `ROADMAP.md` is read
- **THEN** its status says 7 of 12 categories with real data, deforestation is not listed as a placeholder, and no `Pxx`, `Dxx` or `Ixx` ID is added

#### Scenario: Postman collection

- **WHEN** the OWID Postman collection is read
- **THEN** it has data and metadata requests for the two new slugs

#### Scenario: Other docs

- **WHEN** the READMEs, `AGENTS.md` and the fixtures README are read
- **THEN** every list of live categories, shared type files, API modules, web components and fixtures includes the deforestation additions and cross-links stay valid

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

### Requirement: The air quality conventions are recorded

`docs/design-system.md` SHALL record the `guideline` ramp with its validation, the class cuts and names, the playback control and the conventions of the air quality page. `docs/data-sources/air-quality.md` SHALL list the sources in use with their licenses, what is computed, how to update the static files and the discarded sources with reasons. `ROADMAP.md`, `AGENTS.md` and the READMEs SHALL list the new module, endpoints, files, script and workflow, with no roadmap ID added.

#### Scenario: Design system

- **WHEN** `docs/design-system.md` is read
- **THEN** it has the `guideline` ramp and an air quality section, and states nothing about them as pending

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/air-quality.md` is read
- **THEN** it lists SatPM, CEDS, AQLI and McDuffie et al. as in use, explains why AQLI 2025 is used, and marks IHME/GBD, the WHO database, Open-Meteo and OpenAQ as not used with the reason

### Requirement: The glacier melting conventions are recorded

`docs/design-system.md` SHALL gain a "Glacier melting page (glaciers and sea ice)" conventions subsection recording as decided: the order (intro sentence, three key figures, four sections each a card with its own provider state; two sections from one bundled dataset, which are always fresh); the intro and key figures as numbers only, never analogies, each derived from its own section; the rule that a change over a record compares averages and here uses the mean September extent of the first and the latest `SEA_ICE_COMPARISON_WINDOW_YEARS` (10) complete Septembers, named in the method line; metres of water equivalent on the long record's axis with the ice thickness conversion (water equivalent divided by 0.9) in the sentence, tooltip and table; losses drawn as downward bars from a zero baseline and, in the ranking, as positive lengths of "ice lost" with signed values in tooltips and tables; the by-year / cumulative toggle that remounts the chart while its table always shows both views; the one hemisphere toggle that drives both sea ice charts and tables; the zero baseline of the sea ice extent charts (an extent is a magnitude, so a data-following axis would exaggerate the shrinkage) as a deliberate exception to the line-chart rule, and why; `connectNulls` on muted lines only; the complete-year rule for the minimum and maximum chart and its explicit note for the current year; and the note that the Greenland periphery and the Antarctic and subantarctic regions are not the ice sheets. The Visualization Heuristics table, the Chart rules and the color tokens SHALL NOT change, and the "Multi-provider pages" and "Degraded provider states" sections SHALL mention the glacier melting page as a multi-provider page with static sections.

#### Scenario: Conventions are findable

- **WHEN** a reader looks up how the glacier melting page words its sea ice change, scales the sea ice axis, converts ice thickness or treats the current year
- **THEN** `docs/design-system.md` states each as decided

#### Scenario: Nothing pending is settled

- **WHEN** the design system is read after the change
- **THEN** no item it marked pending changed state and no color token was added

### Requirement: Glacier melting data source docs, roadmap, AGENTS and READMEs are updated

`docs/data-sources/glacier-melting.md` SHALL quote the sentence of the WGMS data policy at `https://wgms.ch/data_policy/` ("WGMS data are open access under the requirement of correct citation (see database version), which corresponds to a CC BY 4.0 license by Creative Commons"), give its URL and the verification date 2026-12-02, and note that GlaMBIE is published by WGMS under the same wording and that WGMS and/or the original investigators must be acknowledged. It SHALL list as in use GlaMBIE (DOI, release 2024-07-16, the files used, the license wording and the citation, bundled and how to regenerate), the WGMS reference glacier file (`mb_ref.csv`, columns, the cumulative semantics from 1971, the bare URL without the version parameter and why, the FoG version DOI and the date the citation was last verified, the pre-1970 and sample-size caveats) and the NSIDC Sea Ice Index v4 (the four files, their quirks, public domain); SHALL remove the dead OWID slug `cumulative-mass-balance-of-us-reference-glaciers` and its provider block; SHALL list as discarded, with reasons, the OWID / EPA US reference glaciers, the WGMS FoG per-glacier database, GLIMS polygons, the NSIDC map services, NASA GRACE and the ICESat-2 products (Earthdata login), and OWID snow cover and ice sheet mass balance (ends in 2020). `ROADMAP.md` SHALL update the glacier-melting row of the status text and the coverage matrix to the providers used and the "real data" status line to 10 of 12 categories with no glacier-melting item left pending, in the document's language, with no item IDs added, no ID renumbering needed and no reference to a roadmap item ID in any OpenSpec artifact. `AGENTS.md` SHALL list the `glacier-melting` module and its four endpoints, the `wgms` and `nsidc` provider modules, the two new health indicators in the dependencies list, `glacier-melting.ts` in the shared package, the `glacierMelting*` web files and components, the generator script, and its "E2E never reaches live providers" note SHALL cover the `/wgms` and `/nsidc` fixture routes and base URLs. `README.md`, `apps/api/README.md`, `apps/web/README.md`, `packages/shared/README.md`, `apps/api/.env.example` and the environment tables SHALL list `WGMS_BASE_URL`, `WGMS_CACHE_TTL_SECONDS`, `NSIDC_BASE_URL` and `NSIDC_CACHE_TTL_SECONDS` and the new endpoints.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/glacier-melting.md` is read
- **THEN** it lists GlaMBIE, WGMS `mb_ref.csv` and NSIDC as in use, contains no `cumulative-mass-balance-of-us-reference-glaciers` the WGMS policy sentence with its URL and the verification date, and lists the discarded sources with reasons

#### Scenario: Licensing

- **WHEN** `docs/data-sources/glacier-melting.md` is read
- **THEN** it quotes the WGMS data policy sentence, links `https://wgms.ch/data_policy/` and states the verification date 2026-12-02

#### Scenario: Roadmap

- **WHEN** `ROADMAP.md` is read
- **THEN** the glacier-melting row names GlaMBIE, WGMS and NSIDC, the real-data status counts 10 of 12 categories, and no `Pxx`, `Dxx` or `Ixx` ID is added or renumbered

#### Scenario: AGENTS.md

- **WHEN** `AGENTS.md` is read
- **THEN** its structure tree lists the new modules, files and script, the dependencies health line names `wgms` and `nsidc`, and the fixture-server note covers the new routes and base URLs

#### Scenario: Env docs and READMEs

- **WHEN** `.env.example`, `README.md` and `apps/api/README.md` are read
- **THEN** the four new variables and the four endpoints are listed and the env docs test passes

#### Scenario: Other docs

- **WHEN** any list of live categories, providers or data sources in the docs is read
- **THEN** it includes the new category and providers, cross-links stay valid and `CHANGELOG.md` is untouched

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
