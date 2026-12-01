# Proposal: Refine SEO metadata and structured data

## Why

An SEO audit on 30 Nov 2026 found wrong or incomplete structured data on three pages (the CO2 dataset credits the wrong producer, the endangered species dataset hides a share-alike license, the ocean dataset declares a license name where a URL is required), a home description that names four of the nine live topics, and two titles that search results cut.

## What Changes

- The `license` of every page `Dataset` covers its providers and the sources they republish, always as URLs; every source of `isBasedOn` states its own license when it is known.
- `isBasedOn` names the provider and the producers on every page: the Global Carbon Project on CO2, Our World in Data on deforestation, air quality and endangered species.
- `Dataset` gains `@id`, `publisher` and `inLanguage`; `Organization` gains `sameAs`.
- `/data-sources/` declares the `DataCatalog` the datasets already name.
- `BreadcrumbList` on the live categories, `/data-sources/` and `/privacy/`.
- New site description, home title and social card alt text, and shorter titles for ocean health and endangered species (the `<h1>`s stay).
- `og:locale`, manifest `id` and `description`, no `X-Powered-By`.
- Stale spec text fixed: the Twitter card type, the placeholder used as an example and the list of home cards.

## Capabilities

### Modified Capabilities

- `dataset-structured-data`, `co2-emissions-page`, `global-temperature-page`, `energy-sources-page`, `deforestation-page`, `ocean-health-page`, `endangered-species-page`, `data-sources-page`: structured data.
- `page-metadata`, `seo-metadata`, `home-page`, `web-app-manifest`, `web-security-headers`: metadata and headers.

## Impact

`apps/web` only: no API, shared type or visual component change. Visible text changes: the home description and two home cards. The water footprint page has no `Dataset` yet; that needs an API change and is a separate proposal.
