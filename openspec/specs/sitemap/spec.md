# sitemap Specification

## Purpose

Defines the sitemap route and its home and category URL entries.

## Requirements

### Requirement: Sitemap route

`apps/web/src/app/sitemap.ts` SHALL export an async default function resolving to a `MetadataRoute.Sitemap` array that includes:

- One entry for the home page (`siteUrl() + "/"`), with `changeFrequency: 'weekly'` and `priority: 1.0`.
- One entry for each `ECO_CATEGORIES` slug with live data (`siteUrl() + "/" + slug + "/"`), each with `changeFrequency: 'weekly'` and `priority: 0.8`. Placeholder categories SHALL NOT be listed: their pages declare `noindex` (see `page-metadata`).
- One entry for the data sources page (`siteUrl() + "/data-sources/"`), with `changeFrequency: 'monthly'` and `priority: 0.5`.
- One entry for the privacy page (`siteUrl() + "/privacy/"`), with `changeFrequency: 'yearly'` and `priority: 0.3`, and no `lastModified` (the page has no data date).

All URLs SHALL end with a trailing slash.

#### Scenario: Sitemap includes home URL

- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains an entry whose `url` is the site base URL with a trailing slash

#### Scenario: Sitemap includes all category URLs

- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains exactly one category entry per category with live data (currently 12: every category)

#### Scenario: Sitemap excludes placeholder categories

- **WHEN** the sitemap function is called and awaited
- **THEN** no entry points to a category without live data (none exists today; covered with a registry that omits a category)

#### Scenario: Category entries have correct priority and frequency

- **WHEN** the sitemap function is called and awaited
- **THEN** each category entry has `changeFrequency: 'weekly'` and `priority: 0.8`

#### Scenario: All sitemap URLs have trailing slash

- **WHEN** the sitemap function is called and awaited
- **THEN** every URL in the result ends with `/`

#### Scenario: Sitemap includes the data sources page

- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains exactly one entry whose `url` is `siteUrl() + "/data-sources/"`
- **AND** that entry has `changeFrequency: 'monthly'` and `priority: 0.5`

#### Scenario: Sitemap includes the privacy page

- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains exactly one entry whose `url` is `siteUrl() + "/privacy/"`
- **AND** that entry has `changeFrequency: 'yearly'` and `priority: 0.3`
- **AND** that entry has no `lastModified`, even when every category date is known

#### Scenario: Glacier melting is listed with its data date

- **GIVEN** a sea ice payload whose latest observation is 2026-12-01
- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains one entry for `/glacier-melting/` whose `lastModified` is not earlier than that date and not later than the data of any other section
- **AND** `/reforestation/` has its own entry

#### Scenario: Plastic pollution is listed with its data date

- **GIVEN** a `countries` payload dated 2026-01-14 and OECD sections dated 2024-07-26
- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains one entry for `/plastic-pollution/` whose `lastModified` is `2026-01-14`

#### Scenario: Reforestation is listed with its data date

- **GIVEN** sections dated 2026-10-02 (FAOSTAT), 2026-08-12 (OWID) and bundled sections retrieved on 2026-09-30
- **WHEN** the sitemap function is called and awaited
- **THEN** the result contains one entry for `/reforestation/` whose `lastModified` is the latest of the shown sections' data dates
