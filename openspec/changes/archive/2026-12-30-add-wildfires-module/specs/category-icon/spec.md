# Spec Delta

## ADDED Requirements

### Requirement: Wildfires and deforestation have distinct icons

`wildfires` SHALL use the burning tree and `deforestation` SHALL use a felled forest: two large stumps in front, smaller ones toward the horizon and one standing tree.

#### Scenario: Icons by category

- **WHEN** the icons of both categories are rendered
- **THEN** `wildfires` shows the burning tree and `deforestation` shows the felled forest

#### Scenario: Repeated on one page

- **GIVEN** the same icon in the navigation and in a card
- **WHEN** the page is rendered
- **THEN** the drawing does not depend on an element `id` shared by both copies
