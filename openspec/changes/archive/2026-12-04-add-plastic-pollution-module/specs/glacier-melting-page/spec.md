## MODIFIED Requirements

### Requirement: End-to-end coverage against fixture-backed providers

`apps/web/e2e/glacier-melting.spec.ts` SHALL run against the local fixture server (`/wgms`, `/nsidc`) and the bundled GlaMBIE file, never a live provider, and SHALL cover: the heading and intro; the three key figures; the four section headings; the sort of the ranking table; both toggles (cumulative view, hemisphere); the 90-day table; the page title, description, canonical and absence of `noindex`; the `Dataset` JSON-LD; the sitemap entry of `/glacier-melting/`; and an axe pass in both themes. Only render, overflow and main-control checks SHALL be tagged `@smoke`. The category navigation, SEO and data sources specs SHALL treat the category as live, and the specs that used `glacier-melting` as a placeholder SHALL use `reforestation`.

#### Scenario: Specs pass

- **WHEN** `npx nx e2e web -- e2e/glacier-melting.spec.ts --project=chromium-desktop --trace=off --skipNxCache` runs
- **THEN** every test passes against the fixtures

#### Scenario: Navigation to a placeholder

- **WHEN** the navigation spec follows a link to a placeholder category
- **THEN** it uses `reforestation` and sees the "coming soon" text
