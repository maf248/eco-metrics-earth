## MODIFIED Requirements

### Requirement: Page metadata is unique and indexable

The page SHALL have a unique title, meta description, canonical URL with a trailing slash and Open Graph and Twitter fields, built through the existing category metadata path.

#### Scenario: Metadata values

- **WHEN** `generateMetadata` runs for `ocean-health`
- **THEN** the title is "Ocean Temperature, Sea Level & pH Data", the description is "Ocean health data: daily sea surface temperature and its record, ocean heat content, sea level and ocean pH. Data from Copernicus, NOAA and Our World in Data." (158 characters, unique), the canonical is `{siteUrl}/ocean-health/`, `openGraph` and `twitter` match, and `robots` has no `noindex`

#### Scenario: Heading structure

- **WHEN** the rendered page is inspected
- **THEN** there is exactly one `<h1>` ("Ocean Health") and one `<h2>` per section

#### Scenario: Home card and sitemap

- **WHEN** the home page and the sitemap are built
- **THEN** the home card summary is "Daily sea surface temperature and its record, plus ocean heat, sea level rise and ocean acidification." (at most 120 characters) and the sitemap lists `/ocean-health/`

#### Scenario: Skeleton and registry agree

- **WHEN** the unit tests compare `CATEGORY_PAGES`, `CATEGORY_SKELETONS` and `LIVE_CATEGORY_SUMMARIES`
- **THEN** all three contain `ocean-health`, and the skeleton shows the intro, key figures and the first chart block in order

### Requirement: One Dataset JSON-LD credits every provider and origin present

The page SHALL declare exactly one schema.org `Dataset` in JSON-LD, built from the sections present, whose `isBasedOn` (typed `CreativeWork`) credits every provider and origin of those sections. Its `dateModified` SHALL be the latest data date of those sections, the sea level section counting its last observation (`data.endDate`), because NOAA LSA publishes no update date and its `meta.source.lastUpdated` is the API's retrieval time.

#### Scenario: All sections present

- **WHEN** the structured data is built from five sections
- **THEN** `isBasedOn` includes Copernicus Climate Pulse and C3S/ECMWF, Our World in Data as processor, Met Office HadSST, NOAA NCEI, the US EPA, IAP, MRI/JMA, CSIRO, NOAA Laboratory for Satellite Altimetry and the Hawaii Ocean Time-series (SOEST), and `variableMeasured` has one entry per section

#### Scenario: From present sections only

- **GIVEN** the sea level section is unavailable
- **WHEN** the structured data is built
- **THEN** `isBasedOn` has no NOAA LSA entry and `variableMeasured` has no sea level variable

#### Scenario: Nothing present

- **GIVEN** every section is unavailable
- **WHEN** the page renders
- **THEN** no `Dataset` JSON-LD is rendered

#### Scenario: Sea level is dated by its data

- **GIVEN** only the sea level section, with `data.endDate` `2025-02-15` and a retrieval-time `meta.source.lastUpdated`
- **WHEN** the structured data is built
- **THEN** `dateModified` is `2025-02-15`
