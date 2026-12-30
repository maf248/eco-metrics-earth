# category-icon Specification

## Purpose

Defines the mapping of category slugs and special keys to inline SVG icon components.

## Requirements

### Requirement: Category icon map returns React components

`apps/web/src/lib/categoryIcon.ts` SHALL export a `categoryIconMap` (or equivalent) that maps each `EcoCategory` slug plus the keys `SITE_LOGO` and `NOT_FOUND` to a `React.ComponentType<React.SVGProps<SVGSVGElement>>`.

The module SHALL NOT export SVG path strings for the mapped keys.

#### Scenario: Valid category key returns a component

- **WHEN** `categoryIconMap['air-quality']` is accessed
- **THEN** the value is a React component (a function or class, not a string)

#### Scenario: SITE_LOGO key returns a component

- **WHEN** `categoryIconMap['SITE_LOGO']` is accessed
- **THEN** the value is a React component

#### Scenario: NOT_FOUND key returns a component

- **WHEN** `categoryIconMap['NOT_FOUND']` is accessed
- **THEN** the value is a React component

### Requirement: Wildfires and deforestation have distinct icons

`wildfires` SHALL use the burning tree and `deforestation` SHALL use a felled forest: two large stumps in front, smaller ones toward the horizon and one standing tree.

#### Scenario: Icons by category

- **WHEN** the icons of both categories are rendered
- **THEN** `wildfires` shows the burning tree and `deforestation` shows the felled forest

#### Scenario: Repeated on one page

- **GIVEN** the same icon in the navigation and in a card
- **WHEN** the page is rendered
- **THEN** the drawing does not depend on an element `id` shared by both copies
