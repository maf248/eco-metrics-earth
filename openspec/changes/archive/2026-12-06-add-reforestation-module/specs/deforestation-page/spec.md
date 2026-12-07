## ADDED Requirements

### Requirement: The deforestation page links to reforestation

`DeforestationContent` SHALL end with `RelatedCategoryLinks` containing a link to `/reforestation/` (trailing slash, title from `getCategoryTitle`, with a short reason: forest planted, regrowing and restored). The links SHALL be rendered whatever the state of the sections and SHALL need no API data.

#### Scenario: Link present

- **WHEN** the deforestation page renders with both sections fresh
- **THEN** a `<nav>` named "Related topics" contains a link named `Reforestation` to `/reforestation/`

#### Scenario: Link with every section unavailable

- **GIVEN** both sections unavailable
- **WHEN** the page renders
- **THEN** the link is still present and the data is unchanged
