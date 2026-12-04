# static-category-pages Specification

## Purpose

The 12 eco-category pages under `[category]` are served from cache and refreshed in the background. Categories in the category page registry are generated on their first request, so the build never depends on the BFF; the rest are pre-rendered with their "coming soon" placeholder. Unknown slugs get a real 404 with the complete not-found page, except percent-encoded unknown slugs and valid categories in another case.

## Requirements

### Requirement: Category pages are served from the ISR cache

The `[category]` route SHALL declare a static params function that returns every slug from `ECO_CATEGORIES` **except** the categories that have an entry in the category page registry (`category-page-registry`; today `water-footprint`, `co2-emissions`, `global-temperature`, `energy-sources`, `waste-recycling`, `ocean-health`, `deforestation`, `endangered-species`, `air-quality`, `glacier-melting` and `plastic-pollution`), and `maxDuration = 30`. Next.js SHALL pre-render the remaining category pages at build time and generate the registered categories' pages on demand after their first request; every page is then served from cache and refreshed in the background at most once per day. The route SHALL declare `ensureStatic = 'navigation'`, so a cold first visit to a registered category waits for the complete page and no visit receives a partial one. Unknown slugs SHALL return a real HTTP 404 status before any response body is streamed and before any data fetch, so that a slug outside `ECO_CATEGORIES` is never a soft 404 (status 200 with `noindex`). `maxDuration = 30` SHALL cover the worst-case data fetch (2 attempts × 10 s, also when a page reads several endpoints in parallel) within the Vercel Hobby function limit.

The categories without a registry entry SHALL render the unchanged placeholder (icon + title + "coming soon").

#### Scenario: generateStaticParams returns every category outside the registry

- **WHEN** `generateStaticParams()` is called
- **THEN** it returns an array of objects with shape `{ category: string }` covering every value of `ECO_CATEGORIES` except `water-footprint`, `co2-emissions`, `global-temperature`, `energy-sources`, `waste-recycling`, `ocean-health`, `deforestation`, `endangered-species`, `air-quality`, `glacier-melting` and `plastic-pollution`
- **THEN** the array length equals the number of `ECO_CATEGORIES` minus the number of registry entries (currently 1)

#### Scenario: Static params are never empty

- **GIVEN** a registry that covers every `ECO_CATEGORIES` slug
- **WHEN** the unit test for static params runs
- **THEN** it fails, because the route needs at least one param that can be pre-rendered without the BFF

#### Scenario: Unknown category slugs return 404

- **WHEN** a request arrives for a slug not present in `ECO_CATEGORIES` (e.g., `/unknown-category/`)
- **THEN** the response status is 404 Not Found (not a 200 with `noindex`), for browsers and crawlers alike
- **THEN** no BFF request is made
- **AND** the HTML holds the complete not-found page, visible without JavaScript, unless the slug is percent-encoded or is a valid category in another case

#### Scenario: Build pre-renders the placeholder categories without the BFF

- **WHEN** `npx nx build web` is run, with or without an API server listening
- **THEN** the build output includes static HTML for the 1 placeholder category slug
- **THEN** the build completes successfully and makes no request to the BFF
- **THEN** `/water-footprint/`, `/co2-emissions/`, `/global-temperature/`, `/energy-sources/`, `/waste-recycling/`, `/ocean-health/`, `/deforestation/`, `/endangered-species/`, `/air-quality/`, `/glacier-melting/` and `/plastic-pollution/` are not among the fully pre-rendered pages

#### Scenario: Segment configuration

- **WHEN** the `[category]/page.tsx` module is imported
- **THEN** it exports `maxDuration = 30` and `ensureStatic = 'navigation'` and `instant = false` and exports neither `revalidate` nor `dynamicParams`

#### Scenario: Daily freshness

- **GIVEN** a cached registered category page older than 24 hours and a healthy BFF
- **WHEN** the page is requested
- **THEN** the page is refreshed in the background and later requests receive the new content

#### Scenario: The placeholder category pages are unchanged

- **WHEN** any category page without a registry entry (the remaining placeholder) is rendered (e.g., `/reforestation/`)
- **THEN** it shows the placeholder (icon, `<h1>` title, "{title} metrics — coming soon.")
- **THEN** the whole headline is visible immediately and the cursor does not blink

### Requirement: The unknown-slug rewrite applies to document requests only

The rewrite that sends unknown category slugs to the complete not-found page SHALL be built by `buildUnknownCategoryRewrite` (`apps/web/src/lib/unknownCategoryRewrite.ts`) and SHALL carry `missing: [{ type: 'header', key: 'rsc' }]`, so it never applies to an RSC request (client navigation or prefetch). On Vercel an RSC request for a category generated on demand is routed as `/<slug>.rsc`, which the slug pattern alone would match.

#### Scenario: RSC requests for a live category are not rewritten

- **GIVEN** a category in the registry (e.g., `co2-emissions`), generated on demand
- **WHEN** a request with the `RSC: 1` header arrives for it (client navigation, partial prefetch or segment prefetch), also when the platform routes it internally as `/<slug>.rsc`
- **THEN** the rewrite does not apply
- **AND** the response is `200` with `content-type: text/x-component`

#### Scenario: Document requests for unknown slugs keep the complete 404

- **GIVEN** a request without the `rsc` header for `/unknown-category/`
- **WHEN** it is routed
- **THEN** the rewrite sends it to the not-found path
- **AND** the response is `404` with the complete not-found page visible without JavaScript

#### Scenario: RSC requests for unknown slugs are a 404 without BFF reads

- **GIVEN** a request with the `RSC: 1` header for a slug outside `ECO_CATEGORIES`
- **WHEN** it reaches `[category]`
- **THEN** the page calls `notFound()` before any BFF read
- **AND** the response status is `404`
