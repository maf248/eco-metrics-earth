## Decisions

- **Notes live in the panel**, not in the sections: the question comes up where the figures sit together. They are server-rendered text in the muted style of the source line.
- **Reference periods come from the payloads.** The baselines line needs both the daily and the annual figure, and is shown only when the daily reference period starts after the annual one ends, since its sentence says so.
- **The trend note comes from the payload** (`trend.note`), the same text the section shows.
- The loading skeleton reserves the new lines, so the panel does not shift when the data arrives.
