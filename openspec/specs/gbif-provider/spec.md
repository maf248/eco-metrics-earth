# gbif-provider Specification

## Purpose

Defines how the API reads, checks and credits the IUCN Red List checklist published on GBIF.

## Requirements

### Requirement: A GBIF client reads the IUCN Red List checklist counts

The API SHALL provide a `GbifClient` (in `apps/api/src/modules/providers/gbif/`) that reads the checklist dataset "The IUCN Red List of Threatened Species" (GBIF datasetKey `19491596-35ae-4a91-9a98-85cf505f1bd3`) through the shared `OutboundHttpClient` and `getJson`, with no API key. It SHALL make exactly these requests under `GBIF_BASE_URL` (default `https://api.gbif.org/v1`): the dataset record (`/dataset/<key>`); the overall count (`/species/search?datasetKey=<key>&rank=SPECIES&limit=0&facet=threat`); and one such request per taxonomic group with `highertaxonKey=<key>` added, repeated once per key when a group has several taxa. The taxon keys, the group ids and the dataset key SHALL be developer constants in `gbif.constants.ts`. The parsed result SHALL be cached for `GBIF_CACHE_TTL_SECONDS` (default 86400) and callers SHALL always receive a copy.

#### Scenario: Overall and per-group counts

- **GIVEN** the captured responses of the dataset record, the overall query and the eight group queries
- **WHEN** the client assembles the result
- **THEN** the overall counts are LC 91,517, NT 10,701, VU 18,186, EN 20,372, CR 10,947, EW 83, EX 951 and DD 23,037 (175,794 species with a category; the response `count` is 175,909 because 115 species carry no category)
- **AND** mammals have 6,054 species with 1,372 in CR, EN or VU and 96 EX, and birds 11,185, 1,256 and 164

#### Scenario: Fishes are one request with five taxa

- **WHEN** the fishes group is requested
- **THEN** the URL carries `highertaxonKey=342414438`, `342421497`, `342414232`, `342414159` and `342422531` and the parsed count is 29,371

#### Scenario: Plants and fungi are kingdom queries

- **WHEN** the plants and fungi groups are requested
- **THEN** their `highertaxonKey` values are the kingdom keys `342431004` (Plantae, 78,425 species) and `342429468` (Fungi, 1,351 species)

#### Scenario: Only species are counted

- **WHEN** any search URL is inspected
- **THEN** it contains `rank=SPECIES` and `limit=0`

#### Scenario: An absent facet is zero

- **GIVEN** a group response with no `EXTINCT` or `EXTINCT_IN_THE_WILD` facet entry (fungi)
- **WHEN** it is parsed
- **THEN** the counts for EX and EW are `0`

#### Scenario: Results are cached and copied

- **GIVEN** a successful assembly
- **WHEN** the client is called again within the cache TTL
- **THEN** no further request is made and mutating the first result does not change the second

### Requirement: GBIF requests run with bounded concurrency and fail as a whole

The client SHALL run its ten requests through a bounded-concurrency helper (at most 3 in flight, fixed order) and SHALL reject the whole assembly on the first failure: a section with a missing group, a failed request or an invalid response SHALL NOT be served partially.

#### Scenario: At most three requests in flight

- **GIVEN** a stubbed transport that records how many requests are pending at once
- **WHEN** the client assembles the result
- **THEN** the maximum number in flight is 3 or fewer and all ten requests are made

#### Scenario: One failed group fails the section

- **GIVEN** the amphibians request failing after the transport's retries
- **WHEN** the client assembles the result
- **THEN** it rejects with a `ProviderError` and no partial result is returned or cached

### Requirement: The GBIF parser rejects unusable content

`gbif.parser.ts` SHALL be pure (no I/O) and SHALL throw `ProviderDataError` when: the dataset license is not `http://creativecommons.org/licenses/by/4.0/legalcode`; a response has no `count` or no `THREAT` facet with integer counts; a facet name is not one of the eight Red List statuses (`LEAST_CONCERN`, `NEAR_THREATENED`, `VULNERABLE`, `ENDANGERED`, `CRITICALLY_ENDANGERED`, `EXTINCT_IN_THE_WILD`, `EXTINCT`, `DATA_DEFICIENT`); the facet counts sum to more than `count` (a smaller sum is valid: the checklist holds a few species without a Red List category, 115 overall on 28 Nov 2026, which are not counted as assessed) or fall short of it by more than 1%; the overall response has no species in one of the eight statuses; the eight groups together exceed the overall count of a status; a group has a count of zero or greater than the overall count; or the eight groups together exceed the overall count.

#### Scenario: A changed license is refused

- **GIVEN** a dataset record whose license is CC BY-NC
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown and no figure is served

#### Scenario: Facets that do not add up

- **GIVEN** a group response whose facet counts sum to more than `count`
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: A missing category

- **GIVEN** a response whose facet counts leave more than 1% of `count` without a status, or an overall response without one of the eight statuses
- **WHEN** it is parsed and checked
- **THEN** a `ProviderDataError` is thrown

#### Scenario: A taxon key that matches nothing

- **GIVEN** a group response with `count` 0 (a key that no longer matches)
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

#### Scenario: An unknown status

- **GIVEN** a facet entry named `NOT_EVALUATED`
- **WHEN** it is parsed
- **THEN** a `ProviderDataError` is thrown

### Requirement: GBIF is declared once as a live data source

`GbifStatus` (decorated with `@DataSourceContributor()`) SHALL be the single place that declares GBIF in the catalog: id `gbif`, the shared `GBIF_PUBLISHER` (provider "GBIF", license "CC BY 4.0", source URL the dataset page), the categories that registered, `lastUpdated` from the dataset's `modified` with basis `provider` (the application start until a fresh read is recorded), and one origin: producer "International Union for Conservation of Nature (IUCN)", title "The IUCN Red List of Threatened Species", the DOI URL `https://doi.org/10.15468/0qnb58`, license CC BY 4.0 with the license URL, a notice citing the dataset, its DOI and GBIF, and a disclaimer that the counts and percentages are computed by eco-metrics earth and that IUCN does not endorse the site. The same origin constant SHALL feed the catalog and the payload's `data.origin`. It SHALL return no entry while no category has registered.

#### Scenario: Catalog entry

- **GIVEN** `endangered-species` registered with `GbifStatus`
- **WHEN** the catalog is collected
- **THEN** it has one entry with id `gbif`, license "CC BY 4.0", category `endangered-species`, basis `provider` and the IUCN origin

#### Scenario: No category, no entry

- **GIVEN** no category registered
- **WHEN** `getDataSources()` is called
- **THEN** it returns an empty list

### Requirement: GBIF reachability is one dependency indicator

The API SHALL provide a `GbifHealthIndicator` that probes the provider with a `HEAD` request to `{GBIF_BASE_URL}/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3` with the API `User-Agent` and a 3000 ms timeout and reports under the key `gbif`.

#### Scenario: Reachable

- **GIVEN** the HTTP client answering 200 for the probe URL
- **WHEN** the indicator checks
- **THEN** `gbif` is `up`

#### Scenario: Unreachable

- **GIVEN** the probe failing
- **WHEN** the indicator checks
- **THEN** `gbif` is `down`

### Requirement: GBIF configuration is validated and documented

`GBIF_BASE_URL` (default `https://api.gbif.org/v1`, validated like the other provider base URLs, trailing slash tolerated) and `GBIF_CACHE_TTL_SECONDS` (integer 3600 to 604800, default 86400) SHALL be validated by the env schema, exposed by `AppConfigService`, and listed in `apps/api/.env.example`, the root `README.md` environment table and `apps/api/README.md`.

#### Scenario: Defaults

- **GIVEN** neither variable set
- **WHEN** the config is read
- **THEN** the base URL is `https://api.gbif.org/v1` and the TTL is 86400

#### Scenario: Out-of-range TTL is rejected

- **GIVEN** `GBIF_CACHE_TTL_SECONDS=60`
- **WHEN** the env is validated
- **THEN** validation fails at boot

#### Scenario: Docs list both variables

- **WHEN** the env docs test compares the schema with `.env.example` and the READMEs
- **THEN** both variables appear in each
