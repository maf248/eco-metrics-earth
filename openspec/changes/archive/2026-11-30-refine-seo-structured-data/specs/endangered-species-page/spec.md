## MODIFIED Requirements

### Requirement: Page metadata, title, structured data and discoverability

The page title SHALL be "Endangered Species & IUCN Red List Data" (the root template appends ` | eco-metrics earth`) while the `<h1>` SHALL stay "Endangered Species"; the meta description SHALL be the live description of the page-metadata capability; the page SHALL be indexable (no `noindex`), appear in the sitemap with the home card, and have a category `og-image`. The page SHALL render one schema.org `Dataset` JSON-LD built with `buildMultiProviderDatasetJsonLd` from the sections that are shown, listing the provider and the origins of every shown section as `isBasedOn` `CreativeWork` entries and the license of each, and none when no section is shown.

#### Scenario: Title and heading

- **WHEN** `/endangered-species/` is rendered
- **THEN** the title is "Endangered Species & IUCN Red List Data | eco-metrics earth" and the `<h1>` is "Endangered Species"

#### Scenario: Indexable and listed

- **WHEN** the page, the home and the sitemap are rendered
- **THEN** the page has no `noindex`, the home has a card for it and the sitemap lists `/endangered-species/`

#### Scenario: JSON-LD from present sections

- **GIVEN** the World Bank section unavailable
- **WHEN** the JSON-LD is built
- **THEN** it lists GBIF, IUCN, Our World in Data and WWF/ZSL and nothing of the World Bank section
- **AND** its `license` has both CC BY 4.0 and CC BY-SA 4.0

#### Scenario: No JSON-LD without data

- **GIVEN** no section shown
- **WHEN** the page content is built
- **THEN** no `Dataset` JSON-LD is rendered
