## MODIFIED Requirements

### Requirement: schema.org Dataset structured data

The page SHALL server-render exactly one `Dataset` `<script type="application/ld+json">` block describing the data as a schema.org `Dataset` through the generic builder (see `dataset-structured-data`), built from the same payload as the page: `name` including the union year range (for example "Global temperature anomalies by country and since pre-industrial times, 1850–2025"), a `description` of 50 to 5000 characters stating both baselines and the land-versus-World coverage, `url`, `keywords`, `temporalCoverage` as `1850/endYear` (from the earliest `startYear` to the latest `endYear` of the per-country and global series), `dateModified` from `meta.source.lastUpdated`, two `variableMeasured` `PropertyValue` entries (per-country anomaly against the 1991–2020 baseline, global anomaly against the 1861–1890 baseline, both with the payload's unit), `isBasedOn` listing the OWID dataset (name, version, publisher) and both upstream datasets (ERA5 and HadCRUT5, each with `origin.title`, `origin.url` and `origin.producer` as publisher), and the licenses of the provider and the origins. No `distribution` is declared and there is still only one `Dataset` block per page.

#### Scenario: Dataset in the server-rendered HTML

- **WHEN** the raw HTML of `/global-temperature/` is fetched
- **THEN** it contains exactly one `application/ld+json` block whose `@type` is `Dataset`, whose `url` ends with `/global-temperature/` and whose `temporalCoverage` is `1850/<endYear>`

#### Scenario: Both upstream datasets are credited

- **WHEN** the structured data is built
- **THEN** `isBasedOn` contains three datasets: the OWID one, ERA5 published by the Copernicus Climate Change Service (C3S) and HadCRUT5 published by the Met Office Hadley Centre
- **AND** `variableMeasured` has two entries

#### Scenario: Validators accept the markup

- **WHEN** the block built from real OWID data is checked with the Schema.org Markup Validator
- **THEN** it reports no errors and no warnings
