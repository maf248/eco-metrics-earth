## MODIFIED Requirements

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/plastic-pollution.spec.ts` SHALL run against the local fixture server (OWID routes for the two Cottom charts and their metadata) and the bundled OECD files, never a live provider, and SHALL cover: the heading and intro; the three key figures; the five section headings; the region selectors; the funnel; the measure toggle and the sort of the ranking table; the metric toggle of the outlook; the page title, description, canonical and absence of `noindex`; the `Dataset` JSON-LD; the cross-links; the sitemap entry of `/plastic-pollution/`; and an axe pass in both themes. Only render, overflow and main-control checks SHALL be tagged `@smoke`. The category navigation, SEO, accessibility and data sources specs SHALL treat the category as live.

#### Scenario: Specs pass

- **WHEN** `npx nx e2e web -- e2e/plastic-pollution.spec.ts --project=chromium-desktop --trace=off --skipNxCache` runs
- **THEN** every test passes against the fixtures

#### Scenario: Navigation to a placeholder

- **WHEN** the navigation spec follows a link to a category
- **THEN** it reaches the destination's heading (no category without data ships today, so the "coming soon" page is covered by unit tests)
