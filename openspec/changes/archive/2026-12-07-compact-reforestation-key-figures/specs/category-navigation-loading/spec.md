## MODIFIED Requirements

### Requirement: Content does not shift when data arrives

The skeleton of a data region SHALL repeat the layout of the content it stands for down to the first chart or list, with its text wrapping like the real text, so the replacement does not move what the visitor sees by a visible amount. A figure whose credit sits in a disclosure SHALL be drawn with its one-line source and a one-line disclosure summary, not the credit text.

#### Scenario: First chart or list keeps its position

- **WHEN** a category page replaces its skeletons at any supported viewport width
- **THEN** the top of its first chart or list stays within one line of text of the skeleton's

#### Scenario: Replacing skeletons

- **WHEN** content replaces the skeletons of a category at any supported viewport
- **THEN** the layout shift attributable to the swap stays within the "good" Cumulative Layout Shift threshold of 0.1

#### Scenario: Reforestation figures

- **WHEN** the reforestation skeleton renders
- **THEN** every figure value is one line with no wrapping
- **AND** the first figure shows one source line and one disclosure summary line instead of a long credit paragraph
- **AND** the first chart keeps its position within one line of text at 360, 768, 1024 and 1280 px
