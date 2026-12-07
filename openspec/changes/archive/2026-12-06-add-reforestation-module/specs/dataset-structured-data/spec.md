## MODIFIED Requirements

### Requirement: Pages declare their breadcrumb

Every category page with live data, `/data-sources/` and `/privacy/` SHALL server-render one schema.org `BreadcrumbList` with two items, `Home` and the page's short name, with absolute canonical URLs, in its own JSON-LD block. Placeholder category pages and the home SHALL NOT.

#### Scenario: Live category

- **WHEN** the raw HTML of `/co2-emissions/` is fetched
- **THEN** it has one `BreadcrumbList` whose second item is `CO2 Emissions` at `{siteUrl}/co2-emissions/`

#### Scenario: Placeholder category

- **GIVEN** a category without live data (a test double; none ships today)
- **WHEN** its page renders
- **THEN** it has no JSON-LD block

#### Scenario: Reforestation

- **WHEN** the raw HTML of `/reforestation/` is fetched
- **THEN** it has one `BreadcrumbList` whose second item is `Reforestation` at `{siteUrl}/reforestation/`
