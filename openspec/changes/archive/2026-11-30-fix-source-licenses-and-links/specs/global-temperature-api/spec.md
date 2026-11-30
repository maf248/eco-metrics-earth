## MODIFIED Requirements

### Requirement: Upstream origins are declared once and served in the payload

The measurements are not OWID's: the per-country series comes from the Copernicus Climate Change Service (ERA5) and the long-run global series from the Met Office Hadley Centre (HadCRUT5). Their origins SHALL be defined once, as static `DataSourceOrigin` constants in the module (no OWID call), and those same constants SHALL be (a) passed to `OwidProviderStatus.registerCategory` so the catalog lists them (see `owid-provider-client`) and (b) the only source of `data.origin` (ERA5) and `data.global.origin` (HadCRUT5) in the payload. No origin string SHALL be written anywhere else in `apps/api/src`.

- ERA5: `producer` `Copernicus Climate Change Service (C3S)`, `title` `ERA5 monthly averaged data on single levels from 1940 to present`, `url` `https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-monthly-means?tab=overview`, `license` `{ name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }`, `notice` `Contains modified Copernicus Climate Change Service information`, a `citation` with the dataset DOI `10.24381/cds.f17050d7`, and the `disclaimer` `Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.`
- HadCRUT5: `producer` `Met Office Hadley Centre`, `title` `HadCRUT5`, `url` `https://www.metoffice.gov.uk/hadobs/hadcrut5/`, `license` `{ name: 'Open Government Licence v3.0', url: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/' }`, `notice` `© British Crown Copyright, Met Office, provided under the Open Government Licence v3.0`, and `citation` `Morice et al. (2021), Journal of Geophysical Research: Atmospheres, 126, e2019JD032361, doi:10.1029/2019JD032361`.

In the payload the ERA5 `notice` SHALL be completed with the four-digit year at the start of the ERA5 dataset version in parentheses (`Contains modified Copernicus Climate Change Service information (2026)`); the catalog lists the notice without a year because it is built without calling the provider. The service SHALL throw `ProviderDataError` when the ERA5 dataset version does not start with a four-digit year.

#### Scenario: Notice carries the dataset year

- **GIVEN** a dataset version `2026-10-12`
- **WHEN** the response is built
- **THEN** `data.origin.notice` is `Contains modified Copernicus Climate Change Service information (2026)`

#### Scenario: Unusable dataset version

- **GIVEN** a metadata fixture whose `datasetVersion` is `latest`
- **WHEN** the endpoint is called
- **THEN** the response is `502`

#### Scenario: Licenses are Creative Commons and Open Government

- **WHEN** the endpoint responds
- **THEN** `data.origin.license` is `{ name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }` and `data.global.origin.license.name` is `Open Government Licence v3.0`

#### Scenario: One definition feeds payload and catalog

- **WHEN** the payload origins and the catalog origins for `global-temperature` are compared
- **THEN** they come from the same constants and differ only by the year appended to the ERA5 notice in the payload

#### Scenario: Disclaimer and citation are kept

- **WHEN** the endpoint responds
- **THEN** `data.origin.disclaimer` is the Copernicus no-liability sentence and `data.global.origin.citation` names Morice et al. (2021) with its DOI
