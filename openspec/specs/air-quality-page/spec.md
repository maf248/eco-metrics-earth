# air-quality-page Specification

## Purpose

Show what people breathe, what it costs them, who improved, what worked and where PM2.5 comes from, in plain words.

## Requirements

### Requirement: The page reads five sections independently

`/air-quality/` SHALL be a sectioned provider category reading the five air quality endpoints, each with its own state. A section without data SHALL remove only what depends on it: without PM2.5 one unavailable card replaces the map, the country card and the change lists; without years of life lost the measure toggles and the change lists are absent; without exposure its sentences are absent. One `Dataset` JSON-LD SHALL describe the sections shown.

#### Scenario: Everything available

- **WHEN** the page renders
- **THEN** it shows, in order, the key figures and the sections "How clean is the air?", "Your country over time", "Who cleaned up and who got worse", "What worked", "Where does it come from?" and "About the data"

#### Scenario: PM2.5 is down

- **GIVEN** the PM2.5 section unavailable
- **WHEN** the page renders
- **THEN** one card headed "How clean is the air?" holds the unavailable state
- **AND** the years of life lost figure, the emissions and the sources are still shown

#### Scenario: Years of life lost are missing

- **GIVEN** the life expectancy section failed
- **WHEN** the page renders
- **THEN** the map shows PM2.5 with no measure toggle and the change lists are not rendered

### Requirement: Key figures are plain sentences derived from the payload

The key figures SHALL be server-rendered text derived from the payloads: the average years of life lost; the share of people above the WHO guideline and how many places met it in the latest year; the change of the world average since its peak; and one line explaining PM2.5. Counts SHALL say "places". The word "recommended" SHALL qualify the guideline and it SHALL NOT be called safe. "All of them are islands" SHALL appear only when every place that meets the guideline is in the fixed island list. A missing payload or value SHALL drop its sentence.

#### Scenario: Healthy data

- **WHEN** the page renders with years lost 1.87 in 2023, 99.5% of people above the guideline and 28 of 242 places at or below 5 µg/m³ in 2024
- **THEN** the text reads "Dirty air takes 1.9 years off the average life." and "In 2024, 99.5% of people breathed air above the level recommended by the World Health Organization (WHO). Only 28 of 242 places met it, and all of them are islands."

#### Scenario: A mainland country meets the guideline

- **GIVEN** a place at 4.9 µg/m³ that is not in the island list
- **WHEN** the sentence is built
- **THEN** it ends after the count

### Requirement: The map compares countries in six classes by year

"How clean is the air?" SHALL draw a world map for the selected year (latest by default) with the `guideline` ramp and six classes. For PM2.5: up to 5 (meets the WHO guideline), 5–10, 10–15, 15–25, 25–35 and above 35 µg/m³, a value on a cut belonging to the lower class, each legend label naming the class and its range. For years of life lost: none, under 0.5, 0.5–1, 1–2, 2–3 and 3 or more. A place without a value SHALL be "No data" and inert. The tooltip SHALL lead with the multiple of the guideline and give µg/m³ after it. Changing the measure SHALL clamp the year to the measure's range.

#### Scenario: Default

- **WHEN** the map first renders
- **THEN** it shows PM2.5 for the latest year and nothing is selected

#### Scenario: Class of a boundary value

- **WHEN** a place has exactly 5.0 µg/m³
- **THEN** it is in the class that meets the guideline

#### Scenario: Measure with an earlier last year

- **GIVEN** 2024 selected for PM2.5 and years of life lost ending in 2023
- **WHEN** the user switches to years of life lost
- **THEN** the year becomes 2023

#### Scenario: The table is the text equivalent

- **WHEN** "View data table" is opened
- **THEN** every place with a value is ranked for the same measure and year, and selecting a row selects it on the map

#### Scenario: World exposure sentence

- **WHEN** the map shows PM2.5 for a year of the exposure data
- **THEN** a sentence states the share of people who breathed air at least seven times the guideline that year

### Requirement: Years can be played

A button next to the slider SHALL play the years one by one and pause them. It SHALL never start by itself, SHALL restart from the first year when pressed at the last, and SHALL stop at the last year, when the slider is used, when the measure changes and when the map unmounts. The visually hidden status SHALL be empty while playing and state the year when it stops.

#### Scenario: Play to the end

- **GIVEN** the year 2022 of a range ending in 2024
- **WHEN** play is pressed
- **THEN** the year becomes 2023, then 2024, and playback stops

#### Scenario: Manual change

- **GIVEN** playback running
- **WHEN** the user moves the slider
- **THEN** playback stops at the chosen year

### Requirement: The map and the country card share the selection

Selecting a place on the map or in its table SHALL show a sentence with its value and SHALL select it in "Your country over time"; choosing a place there SHALL highlight it on the map. Selecting the same place again SHALL return to World. The selection SHALL be component state only.

#### Scenario: From the map to the card

- **WHEN** Argentina is selected on the map
- **THEN** the card shows Argentina and the sentence reads "Argentina, 2024: 14.5 µg/m³, 2.9 times the WHO guideline."

#### Scenario: From the card to the map

- **WHEN** Poland is chosen in the card
- **THEN** Poland is highlighted on the map

### Requirement: The country card shows the trend and its cost

"Your country over time" SHALL draw the selected place's line with the World as a dotted line and, for PM2.5, a labelled reference line at the guideline, on an axis that includes zero, with a measure toggle and a year table. A sentence SHALL state the years of life lost in the latest year, in months when under one year, and say so when there is none. World alone SHALL draw one line.

#### Scenario: Under one year

- **GIVEN** Argentina with 0.71 years in 2023
- **WHEN** the card shows Argentina
- **THEN** the sentence says people in Argentina lose about 9 months of life to air pollution

#### Scenario: No loss

- **GIVEN** a place with 0 years
- **WHEN** it is selected
- **THEN** the sentence says its human-made pollution is already within the WHO guideline

#### Scenario: No AQLI row

- **GIVEN** a place without years of life lost
- **WHEN** it is selected
- **THEN** the sentence is absent and the years measure reads "No data"

### Requirement: Changes since the first year are listed

"Who cleaned up and who got worse" SHALL list the five largest percentage falls and the five largest rises of PM2.5 between the first and the latest year among places with at least 5 million people, as server-rendered text with both values, under a sentence that counts how many of those places have cleaner air. The threshold SHALL be stated.

#### Scenario: Lists

- **WHEN** the section renders
- **THEN** Hungary leads the falls and Papua New Guinea the rises, each with signed percentages and both concentrations

### Requirement: Emissions show what policy achieved

"What worked" SHALL draw annual emissions since 1950 of a selectable place (World by default) and pollutant (sulfur dioxide by default), from zero, in million tonnes, or thousand tonnes for a place that never reaches one million. A sentence SHALL compare the latest year with the peak, or say that the latest year is the highest since the first one. A static sentence derived from the payload SHALL give the fall of sulfur dioxide in the United States and the European Union since their peaks.

#### Scenario: Default

- **WHEN** the section renders
- **THEN** it states that sulfur dioxide emissions fell by 94% in the United States and in the European Union since their peaks

#### Scenario: Still rising

- **WHEN** ammonia is chosen for the World
- **THEN** the sentence says that the latest year is the highest since 1950

### Requirement: Sources are shown per country

"Where does it come from?" SHALL draw horizontal bars from zero of the ten source groups of a selectable place, sorted by share, with the year stated and a table that describes each group. "Other and unexplained" SHALL always be last.

#### Scenario: Default

- **WHEN** the section renders
- **THEN** it shows World for 2017 with homes first

### Requirement: The method is stated

"About the data" SHALL say that PM2.5 is an annual estimate from satellites, models and monitors, includes natural dust and is not a real-time air quality index; that years of life lost count only pollution from human activity; that the class names are ours while the cuts are the WHO guideline and interim targets; what is computed by eco-metrics earth; and that air pollutants and greenhouse gases often share sources but are different problems, with a link to CO2 Emissions. Each card SHALL credit its provider and producer.

#### Scenario: Notes

- **WHEN** the page renders
- **THEN** the notes and one attribution per dataset are in the HTML
