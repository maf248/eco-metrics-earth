## ADDED Requirements

### Requirement: The waste and recycling page links to plastic pollution

`/waste-recycling/` SHALL end with a link to `/plastic-pollution/` (a `NavigationLink` with a trailing-slash href, named with the category's title and a short sentence that says plastic is covered there, from use to the ocean), rendered by the shared `RelatedCategoryLinks` component. The link SHALL NOT repeat any plastic pollution data and SHALL NOT change the page's data sections, key figures or `Dataset`.

#### Scenario: Link to plastic pollution

- **WHEN** `/waste-recycling/` renders
- **THEN** it has a link to `/plastic-pollution/` below the data sections

#### Scenario: Data unchanged

- **WHEN** the page renders with and without the link in a unit test
- **THEN** the sections, key figures and `Dataset` are identical
