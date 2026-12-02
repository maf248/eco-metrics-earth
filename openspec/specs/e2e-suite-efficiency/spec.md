# e2e-suite-efficiency Specification

## Purpose

Keeps the E2E skeleton alignment check fast without losing coverage: one width per layout, a navigation payload held only until the skeleton is measured, and keyboard activation of the category links.

## Requirements

### Requirement: Skeleton alignment is checked once per layout

The skeleton alignment check of `category-navigation.spec.ts` SHALL run every live category whose page has skeletons (all nine today: CO2 emissions, global temperature, air quality, deforestation, ocean health, endangered species, energy sources, water footprint and waste and recycling) at 360, 768, 1024 and 1280 px: the narrowest phone, the `sm` and `md` layouts, the `lg` layout with the sidebar, and the `xl` layout. It SHALL keep the drift tolerance of 28 px.

#### Scenario: One test per category and width

- **WHEN** the tests of `category-navigation.spec.ts` are listed for `chromium-desktop`
- **THEN** there is one skeleton alignment test per category and width, for exactly the widths 360, 768, 1024 and 1280: 36 tests

#### Scenario: A map below the fold on phones

- **GIVEN** a category whose first chart is a map rendered only when it scrolls into view (air quality, waste and recycling)
- **WHEN** the check runs at 360 px
- **THEN** it compares the skeleton with the map's card content, the chart or its placeholder, whichever is shown

#### Scenario: Waste and recycling at every width

- **WHEN** the check navigates to `waste-recycling` at 360, 768, 1024 and 1280 px
- **THEN** the top of the map stays within 28 px of the map skeleton's

### Requirement: The skeleton alignment check activates links with the keyboard

Each skeleton alignment test SHALL activate the category link with the keyboard (`press('Enter')`), because on phones and tablets the dev server's indicator covers the first item of the bottom navigation and intercepts pointer clicks.

#### Scenario: First bottom-navigation item on a phone

- **GIVEN** a 360 px viewport, where `Waste & Recycling` is the first item of the bottom navigation
- **WHEN** the skeleton alignment test for `waste-recycling` activates its link
- **THEN** the client navigation starts and the skeleton is shown

### Requirement: The skeleton alignment check holds the payload until it measures

Each skeleton alignment test SHALL hold the route payload of its navigation until it has measured the skeleton, then release it. The test SHALL assert that the skeleton is visible before measuring it, so a missing skeleton fails on that assertion. The hold SHALL end by itself 10 s after the click at the latest. Tests that check behavior of a slow navigation SHALL keep the fixed delay.

#### Scenario: Payload released after measuring

- **GIVEN** a skeleton alignment test that has clicked a category link
- **WHEN** the skeleton has been measured
- **THEN** the held payload is released at once and the test compares the position of the content with the skeleton's

#### Scenario: A hold never blocks a run

- **GIVEN** a skeleton alignment test whose skeleton never appears
- **WHEN** the test runs
- **THEN** it fails on the visibility assertion of the skeleton
- **AND** the payload is released no later than 10 s after the click
