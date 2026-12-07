# dataset-structured-data Specification

## Purpose

Build schema.org Dataset JSON-LD for category pages from the BFF payload and its attribution meta, so search engines can index each dataset with its coverage, license and sources.

## Requirements

### Requirement: A generic schema.org Dataset builder

`apps/web/src/lib/datasetJsonLd.ts` SHALL export a pure `buildDatasetJsonLd` that builds the parts every dataset page shares and takes the category-specific parts as input. From `meta` and the canonical URLs it SHALL produce `@context`, `@type: 'Dataset'`, `url`, `isAccessibleForFree: true`, `@id` (`<page URL>#dataset`), `inLanguage: 'en'`, `license` (see "The license covers every source and is always a URL"), `publisher` (the site as an `Organization`, with the `@id` of the home), `creator` (the provider as an `Organization`), `dateModified` (`meta.source.lastUpdated`), `spatialCoverage` (a `Place` named World with a whole-Earth `GeoShape` box, left out when the input says the data is not worldwide) and `includedInDataCatalog` (the `DataCatalog` of the site's `/data-sources/` page, by `@id`, name and URL). From its input it SHALL take `name`, `description`, `keywords`, `temporalCoverage` (`startYear/endYear`, left out when not given), `variableMeasured` and `isBasedOn` unchanged. `licenseUrl` (the versioned Creative Commons URL derived from the API's license name, `undefined` otherwise) SHALL move into the same module. `buildCo2DatasetJsonLd` SHALL remain as a thin wrapper that supplies the CO2 fields. No `distribution` is produced. The generic `JsonLd` component is reused as is.

#### Scenario: CO2 output is unchanged

- **GIVEN** the input of the `co2StructuredData` suite
- **WHEN** `buildCo2DatasetJsonLd` runs
- **THEN** its fields come from the generic builder, and `isBasedOn` lists the provider's dataset and the Global Carbon Project

#### Scenario: Shared fields come from the generic builder

- **WHEN** `buildDatasetJsonLd` is called with a name, description, keywords, coverage, variables and `isBasedOn`
- **THEN** the result carries those unchanged plus `url`, `license`, `creator`, `dateModified`, `spatialCoverage` and `includedInDataCatalog` derived from `meta` and the URLs

#### Scenario: License derivation

- **WHEN** the license name is `CC BY 4.0`
- **THEN** `license` is `https://creativecommons.org/licenses/by/4.0/`
- **AND** `licenseUrl` of a non-Creative-Commons name is `undefined`

#### Scenario: No distribution

- **WHEN** the builder runs
- **THEN** the result has no `distribution` property

### Requirement: Sources are declared as CreativeWork

Every entry of a page Dataset's `isBasedOn` SHALL be a schema.org `CreativeWork`, never a `Dataset`, so search engines do not validate another site's dataset as a Dataset item of this page. `apps/web/src/lib/datasetJsonLd.ts` SHALL export `buildSourceWork`, which every category builder uses for its sources: it SHALL produce `@type: 'CreativeWork'`, `name` and `url`, `publisher` when it is known (an `Organization` with `name` and, when known, `url`), plus `version`, `citation` and `license` (a URL) only when given. `buildOriginWork` SHALL build the source of a `DataSourceOrigin` and `buildProviderWork` that of a provider, named by the dataset it publishes or by itself; the category builders SHALL use them for every origin and live provider. The page's own Dataset keeps `@type: 'Dataset'`.

#### Scenario: A source is a CreativeWork

- **WHEN** `buildSourceWork` is called with a name, a URL and a publisher
- **THEN** the result has `@type` `CreativeWork` and carries them
- **AND** it has no `version`, `citation` or `license` unless they were given

#### Scenario: No source is typed Dataset

- **WHEN** the Dataset of any category page is built
- **THEN** every `isBasedOn` entry has `@type` `CreativeWork`

### Requirement: The license covers every source and is always a URL

The `license` of a page `Dataset` SHALL be the distinct license URLs of its providers and of its `isBasedOn` sources: a single value when they agree, a list otherwise, and absent when none is known. A license name SHALL NOT be emitted. A dataset compiled from publications whose licenses are not all known SHALL leave it out, on the `Dataset` and on its sources. An origin's license SHALL be its Creative Commons deed when its name is a Creative Commons license, and the URL the API declares otherwise.

#### Scenario: A stricter origin is declared

- **GIVEN** a provider licensed CC BY 4.0 that republishes an origin licensed CC BY-SA 4.0
- **WHEN** the Dataset is built
- **THEN** `license` lists both deeds

#### Scenario: A name is never a license

- **GIVEN** a provider whose license name is `Public domain` and whose origin declares a license page
- **WHEN** the Dataset is built
- **THEN** `license` has the page's URL and not the name

#### Scenario: Licenses not all known

- **WHEN** the water footprint Dataset is built
- **THEN** neither it nor any of its sources has `license`

### Requirement: Sources credit providers and producers

The `isBasedOn` of every Dataset whose data a live provider republishes SHALL name both the provider and the upstream producers. The source of an origin SHALL have its producer as `publisher`; the source of the provider's dataset SHALL have the provider.

#### Scenario: CO2 credits its producer

- **WHEN** the CO2 Dataset is built
- **THEN** `isBasedOn` has the dataset published by Our World in Data and the source published by the Global Carbon Project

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
