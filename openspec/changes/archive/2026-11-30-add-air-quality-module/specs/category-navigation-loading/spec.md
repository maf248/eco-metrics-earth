## MODIFIED Requirements

### Requirement: Direct visits to category pages deliver complete HTML

A direct request for a category page SHALL return HTML whose visible document already holds the heading, the server-rendered content and the structured data. It SHALL NOT contain a loading fallback, and that content SHALL NOT sit inside a hidden element awaiting a script.

#### Scenario: Provider-backed page from cache

- **GIVEN** `/co2-emissions/` is cached
- **WHEN** it is requested without executing JavaScript
- **THEN** the `<h1>`, the intro, the key figures, the data tables and the Dataset JSON-LD are present outside any hidden element
- **AND** the document has no `aria-busy="true"` element and exactly one `<main id="main-content">`

#### Scenario: Multi-provider page from cache

- **GIVEN** `/ocean-health/` is cached
- **WHEN** it is requested without executing JavaScript
- **THEN** the `<h1>`, the intro, the key figures, the five section headings, the data tables and the Dataset JSON-LD are present outside any hidden element

#### Scenario: Placeholder page

- **WHEN** `/reforestation/` is requested without executing JavaScript
- **THEN** the `<h1>` and the "coming soon" text are present outside any hidden element

#### Scenario: Source order follows reading order

- **WHEN** the HTML of a cached category page is read in source order
- **THEN** `<main>` and its content come before the `<footer>`

### Requirement: Category header appears immediately on client navigation

On a client navigation to a category, from any route, the icon and `<h1>` of the destination SHALL appear as soon as the link is followed, from shared configuration, without waiting for the network and without a placeholder. Navigation state SHALL point at the destination from that moment.

#### Scenario: Slow data does not delay the header

- **GIVEN** a user on `/reforestation/` and a destination whose data takes seconds to arrive
- **WHEN** the user follows the link to `/co2-emissions/`
- **THEN** the "CO2 Emissions" heading and its icon are shown before the data arrives

#### Scenario: Header has no skeleton

- **WHEN** any client navigation to a category is in progress
- **THEN** no skeleton covers the icon or the heading

#### Scenario: Navigating from a page that is not a category

- **GIVEN** a user on `/` and a destination whose data takes seconds to arrive
- **WHEN** the user follows the link to `/water-footprint/`
- **THEN** the heading of the destination is shown before the data arrives

#### Scenario: Destination opens at the top

- **GIVEN** a user scrolled down a page
- **WHEN** the user follows a link to a category
- **THEN** the destination's header is shown at the top of the page, without smooth scrolling

#### Scenario: Pending link is marked active

- **WHEN** a client navigation is in progress
- **THEN** the navigation highlights the link of the destination
