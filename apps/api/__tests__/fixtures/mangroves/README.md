# Mangrove Atlas fixtures

Answers of the Mangrove Atlas API (`https://mangrove-atlas-api.herokuapp.com/api/v2`), captured
once on 2026-12-06 (Global Mangrove Watch v4.1.12). They are real answers, never created inside a
test.

| File                                                                        | Request                                                |
| --------------------------------------------------------------------------- | ------------------------------------------------------ |
| `locations.json`                                                            | `/locations`, trimmed (see below)                      |
| `world-habitat_extent.json`, `world-net_change.json`                        | `/widgets/<widget>?location_id=worldwide`              |
| `world-restoration-potential.json`                                          | `/widgets/restoration-potential?location_id=worldwide` |
| `<ISO3>-habitat_extent.json`, `<ISO3>-net_change.json` (AUS, BRA, IDN, ARE) | `/widgets/<widget>?location_id=<numeric id>`           |

Hand edits: `locations.json` keeps only the `worldwide` entry, the four countries above and one
protected area (`wdpa`), and only the fields `name`, `location_type`, `iso`, `location_id` and
`id` (the real entries also hold bounds and lengths). The widget answers are unmodified.

Facts the tests rely on: every series covers 1985 to 2025; the net change equals the change of the
extent; in 1986 the gain minus loss of the World and of these four countries differs from the net
change (98.44 km2 for the World), which is the case the transform nulls.
