## MODIFIED Requirements

### Requirement: Static dataset sources are derived from the dataset

The water-footprint dataset SHALL contribute one `dataset` source with `id: 'water-footprint'` and `categories: ['water-footprint']`. Its `publications` SHALL be derived from the loaded dataset by grouping rows on the pair (`source`, `sourceUrl`): one publication per distinct pair, with `citation` = `source`, `url` = `sourceUrl`, `entryCount` = number of rows in the group, `publishedYear` parsed from the citation (see `water-footprint-api-data`), and `publisher` resolved by the shared `resolvePublisher(sourceUrl)` (omitted when none). No bibliography text SHALL exist outside `water-footprint.json`. When the dataset is empty (data file absent), the service SHALL contribute nothing.

#### Scenario: Distinct citations deduplicated

- **GIVEN** the real dataset where 37 rows cite the same Poore & Nemecek (2018) URL
- **WHEN** the dataset contribution is built
- **THEN** that citation appears exactly once with `entryCount: 37` and `publishedYear: 2018`
- **AND** the sum of all `entryCount` equals the number of dataset rows (60) and there are 17 publications

#### Scenario: Same citation with different URLs stays separate

- **GIVEN** two rows with the same `source` and different `sourceUrl`
- **WHEN** the contribution is built
- **THEN** two publications are produced

#### Scenario: Bibliography follows the data

- **GIVEN** a service constructed over a fixture dataset with three distinct pairs
- **WHEN** the contribution is built
- **THEN** exactly three publications are returned, with no citation that is absent from the fixture

#### Scenario: Empty dataset contributes nothing

- **GIVEN** the data file is absent and the service initialised with an empty dataset
- **WHEN** `getDataSources()` is called
- **THEN** it returns `[]`
