# back-navigation-scroll Specification

## Purpose

Brings a page back to where the visitor left it when they return with the back or forward buttons, even when its charts are still mounting.

## Requirements

### Requirement: Back navigation restores the scroll position once the page is tall enough

When the browser returns to a page left by a client navigation, the page SHALL scroll back to the position it had when it was left. If the page is still too short for that position, the position SHALL be applied again each time the page grows, until it is reached. The retry SHALL stop after 5 s, as soon as the visitor scrolls, clicks or touches the page or presses a key, and when the browser moves to another history entry.

#### Scenario: Page already tall enough

- **GIVEN** a page left at 600 px by a client navigation
- **WHEN** the visitor goes back to it and it is already taller than 600 px plus the viewport
- **THEN** it scrolls to 600 px on the next frame and nothing is retried

#### Scenario: Page still growing

- **GIVEN** a page left at 600 px by a client navigation
- **WHEN** the visitor goes back to it and its charts are still mounting, so the browser clamps the position
- **THEN** the position is applied again as the page grows, and the page ends at 600 px

#### Scenario: The visitor scrolls first

- **GIVEN** a restore that is still waiting for the page to grow
- **WHEN** the visitor scrolls, clicks or touches the page or presses a key
- **THEN** the restore stops and the page stays where the visitor put it

#### Scenario: The page never grows enough

- **GIVEN** a restore that is still waiting for the page to grow
- **WHEN** 5 s pass
- **THEN** the restore stops

#### Scenario: The visitor goes back or forward again

- **GIVEN** a restore that is still waiting for the page to grow
- **WHEN** the browser moves to another history entry
- **THEN** the restore stops and does not move the new page
