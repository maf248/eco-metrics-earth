## ADDED Requirements

### Requirement: The ocean health page links to plastic pollution

`/ocean-health/` SHALL end with a link to `/plastic-pollution/` (a `NavigationLink` with a trailing-slash href, named with the category's title and a short sentence that says plastic in the ocean is covered there), rendered by the shared `RelatedCategoryLinks` component. The link SHALL NOT repeat any plastic pollution data and SHALL NOT change the page's sections, key figures or `Dataset`, and it SHALL render whatever the state of the page's sections (it needs no data).

#### Scenario: Link to plastic pollution

- **WHEN** `/ocean-health/` renders
- **THEN** it has a link to `/plastic-pollution/` below the sections

#### Scenario: Link without data

- **GIVEN** every section of the page unavailable
- **WHEN** the page renders
- **THEN** the link is still rendered
