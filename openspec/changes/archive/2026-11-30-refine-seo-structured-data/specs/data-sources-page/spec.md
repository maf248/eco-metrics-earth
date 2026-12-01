## MODIFIED Requirements

### Requirement: Data sources page SEO

The page SHALL export metadata with title `Data sources` (rendered `Data sources | eco-metrics earth`), a description unique among site pages, `alternates.canonical` = `${siteUrl()}/data-sources/`, and `openGraph` / `twitter` built with `buildOpenGraph` / `buildTwitter` from `@/lib/socialMetadata`. The page SHALL emit a schema.org `BreadcrumbList` and the `DataCatalog` that every page `Dataset` names in `includedInDataCatalog`, with the same `@id`, name and URL; the catalog SHALL nest no `Dataset`.

#### Scenario: Metadata

- **WHEN** `generateMetadata` (or the `metadata` export) is evaluated
- **THEN** the title, description, canonical URL ending in `/data-sources/`, and the OpenGraph and Twitter fields (including the shared card image) are present

#### Scenario: Data catalog

- **WHEN** the raw HTML of `/data-sources/` is fetched
- **THEN** it contains one `DataCatalog` block whose `@id` is `{siteUrl}/data-sources/#catalog`, and no `Dataset`

#### Scenario: Canonical in the rendered HTML

- **WHEN** `/data-sources/` is loaded in a browser
- **THEN** `link[rel="canonical"]` ends with `/data-sources/` and `og:title` matches the page title
